# Browser test of the full Solve path. Needs: npm run build && OASIS_MOCK=1 npx next start -p 3111, and python3 playwright with Chrome.
import asyncio
from playwright.async_api import async_playwright
async def run(w,h,tag):
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':w,'height':h});errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'font' not in m.text.lower() and '403' not in m.text else None)
        await pg.goto('http://localhost:3111/');await pg.wait_for_timeout(800)
        await pg.screenshot(path=f'{tag}_home.png')
        await pg.fill('input[aria-label="Problem title"]','Moto riders lose money because fuel prices change daily')
        await pg.click('.hform button');await pg.wait_for_timeout(1500)
        print(tag,'chip:',await pg.locator('.scchip').inner_text())
        seq=[]
        for i in range(40):
            if '/solve/' not in pg.url: break
            await pg.wait_for_timeout(500)
            if await pg.locator('h1.big').count(): seq.append((await pg.locator('h1.big').first.inner_text())[:30])
            if i<6: await pg.screenshot(path=f'{tag}_s{i}.png')
            if await pg.locator('.payb.yes').count():
                for x in ['yes','yes','maybe','yes','no']:
                    await pg.locator('.payb.'+x).first.click();await pg.wait_for_timeout(100)
            elif await pg.locator('.stile').count():
                await pg.locator('.stile').first.click();continue
            if await pg.locator('.scbtn.on').count():
                for _ in range(3):
                    if await pg.locator('.scbtn.on').count(): await pg.locator('.scbtn.on').first.click()
            if await pg.locator('.scnext').count(): await pg.locator('.scnext').first.click()
        print(tag,'path:',seq)
        await pg.wait_for_timeout(500)
        print(tag,'back home:',pg.url, 'errors:',errs or 'none')
        # persistence
        await pg.goto('http://localhost:3111/');await pg.wait_for_timeout(600)
        print(tag,'problems listed:',await pg.locator('.hlist li').count())
        await b.close()
async def main():
    await run(390,844,'m');await run(1280,800,'d')
asyncio.run(main())

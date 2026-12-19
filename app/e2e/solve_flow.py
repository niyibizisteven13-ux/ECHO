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
        k=lambda:pg.locator('.scchip').inner_text()
        print(tag,'chip:',await k());await pg.screenshot(path=f'{tag}_auto.png')
        seq=[]
        async def step(label=None):
            await pg.wait_for_timeout(700)
            h1=await pg.locator('h1.big').first.inner_text()
            seq.append(h1[:34])
        await step()
        await pg.click('.scnext');await step()                      # accept -> share
        await pg.screenshot(path=f'{tag}_share.png')
        await pg.click('.scnext');await step()                      # did it -> what happened
        await pg.screenshot(path=f'{tag}_res.png')
        await pg.locator('.stile >> nth=1').click();await step()    # no answer -> share2
        await pg.click('.scnext');await step()
        await pg.locator('.stile >> nth=0').click();await step()    # some said -> talk
        for x in ['yes','yes','maybe','yes']:
            await pg.locator('.payb.'+x).click();await pg.wait_for_timeout(120)
        await pg.screenshot(path=f'{tag}_talk.png')
        await pg.click('.scnext');await step();await pg.locator('.stile >> nth=0').click();await step()  # verdict
        await pg.screenshot(path=f'{tag}_verdict.png')
        await pg.click('.scnext');await step()                      # ask10
        await pg.click('.scnext');await step();await pg.locator('.stile >> nth=0').click();await step()  # need
        await pg.screenshot(path=f'{tag}_need.png')
        await pg.click('.scnext');await step()                      # try
        for _ in range(3): await pg.locator('.scbtn.on').click()
        await pg.click('.scnext');await step();await pg.locator('.stile >> nth=0').click();await step()  # price
        await pg.screenshot(path=f'{tag}_price.png')
        await pg.click('.scnext');await step()                      # sell
        await pg.locator('.scbtn.on').click()
        await pg.click('.scnext');await step();await pg.locator('.stile >> nth=0').click();await step()  # earn
        await pg.screenshot(path=f'{tag}_earn.png')
        await pg.click('.scnext');await step()                      # fix
        await pg.click('.scnext');await step()                      # grow
        await pg.screenshot(path=f'{tag}_grow.png')
        print(tag,'path:',seq)
        await pg.click('.scnext');await pg.wait_for_timeout(800)
        print(tag,'back home:',pg.url, 'errors:',errs or 'none')
        # persistence
        await pg.goto('http://localhost:3111/');await pg.wait_for_timeout(600)
        print(tag,'problems listed:',await pg.locator('.hlist li').count())
        await b.close()
async def main():
    await run(390,844,'m');await run(1280,800,'d')
asyncio.run(main())

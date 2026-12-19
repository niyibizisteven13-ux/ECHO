export default function Home() {
  return (
    <main style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', padding: 24, textAlign: 'center' }}>
      <div>
        <h1 style={{ fontSize: 56, margin: 0, letterSpacing: '-0.03em' }}>Echo</h1>
        <p style={{ opacity: 0.7, fontSize: 18 }}>Turn a problem into a fix or a first customer.</p>
        <p style={{ opacity: 0.45, fontSize: 14 }}>Milestone 1: skeleton, database rules and the Oasis plan builder. The Solve path comes next.</p>
      </div>
    </main>
  );
}

/** Shown while a screen loads: the shape of a post, so nothing jumps when it arrives. */
export function PostSkeleton() {
  return (
    <div className="f-page sk" role="status" aria-label="Loading">
      {[0, 1].map((i) => (
        <div key={i} className="sk-post" aria-hidden="true">
          <div className="sk-head"><span className="e-skel sk-av" /><span className="e-skel sk-line" /></div>
          <div className="e-skel sk-media" />
          <span className="e-skel sk-line" /><span className="e-skel sk-line short" />
        </div>
      ))}
    </div>
  );
}

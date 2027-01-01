export default function StaticArtworkFallback({
  cover,
}: {
  cover: HTMLImageElement | null;
}) {
  return (
    <div className="ed-static-artwork">
      {cover && (
        <img
          src={cover.src}
          width={1024}
          height={1536}
          alt="My Gayography — complete approved book cover"
        />
      )}
      <p>3D is unavailable. The complete story remains readable below.</p>
    </div>
  );
}

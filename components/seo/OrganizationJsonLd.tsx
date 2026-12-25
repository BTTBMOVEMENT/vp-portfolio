export default function OrganizationJsonLd() {
  const data = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "BTTB MOVEMENT",
    url: "https://bttbmovement.com",
    description:
      "BTTB MOVEMENT is a daily newspaper of the Reformed churches, with the whole Bible in Hebrew and Greek.",
    email: "bttbmovement@gmail.com",
    sameAs: [
      "https://x.com/BTTBMovement",
      "https://www.instagram.com/24minus0.024/",
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
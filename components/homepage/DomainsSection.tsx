import SectionRow from "@/components/ui/SectionRow";

const domains = [
  "DevOps",
  "IOT-Hardware",
  "Kaggle",
  "ML-Research",
  "Open Source",
  "Web Development",
  "Competitive Programming",
  "App Development",
  "AOSP",
  "Systems Engineering",
  "Hackathon",
  "Cybersecurity",
];

export default function DomainsSection() {
  return (
    <div id="domains">
      <SectionRow title="Domains we Love">
        <p className="lede max-w-[46ch]">
          Our club covers a wide range of interests and fields, bringing unique
          perspectives and expertise to every project!
        </p>
        <ul className="mt-10 grid grid-cols-2 gap-x-5 md:grid-cols-3 md:gap-x-8">
          {domains.map((domain) => (
            <li
              key={domain}
              className="border-t border-rule py-3.5 tracking-[-0.015em] md:text-lg"
            >
              {domain}
            </li>
          ))}
        </ul>
      </SectionRow>
    </div>
  );
}

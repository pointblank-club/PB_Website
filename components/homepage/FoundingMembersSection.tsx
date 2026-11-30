import Image from "next/image";
import SectionRow from "@/components/ui/SectionRow";
import mohitImg from "@/public/images/mohit.webp";
import soumyaImg from "@/public/images/soumya.webp";
import ashutoshImg from "@/public/images/ashutosh.webp";

const members = [
  {
    name: "Mohit Agarwal",
    bio: "Mohit, SDE2 at Glance, is the driving force behind Point Blank's Competitive Programming culture. He has won several contests, including the Nokia Collegiate Code Rally, and qualified for ACM-ICPC Regionals.",
    img: mohitImg,
    linkedin: "https://linkedin.com/in/mohit-agarwal1",
  },
  {
    name: "Soumya Pattanayak",
    bio: "A top coder at Point Blank, Soumya has worked at Amazon and Verse Innovation. He's an ACM-ICPC regionalist known for his problem-solving skills and innovative projects.",
    img: soumyaImg,
    linkedin: "https://linkedin.com/in/soumya713",
  },
  {
    name: "Ashutosh Pandey",
    bio: "Ashutosh, Compiler Engineer at AMD, excelled in Open Source and Hackathons. As a student, he did GSoC with Arduino, won the Smart India Hackathon, and mentored students for prestigious programs.",
    img: ashutoshImg,
    linkedin: "https://linkedin.com/in/ashupdsce",
  },
];

export default function FoundingMembersSection() {
  return (
    <div id="founding-members">
      <SectionRow title="Our Founding Members" divider={false}>
        <p className="lede max-w-[46ch]">
          Point Blank is a passion project, born from a shared excitement to
          build and lead a platform for like-minded, driven students to come
          together and learn from each other.
        </p>
        <div className="mt-11 grid gap-9 sm:grid-cols-3 sm:gap-8">
          {members.map((member) => (
            <article key={member.name}>
              <Image
                src={member.img}
                alt={member.name}
                sizes="(max-width: 640px) 132px, 270px"
                className="aspect-square w-33 rounded-xs object-cover sm:w-full"
              />
              <h3 className="mb-2 mt-4 text-[19px] font-medium tracking-[-0.02em]">
                <a
                  href={member.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline-offset-4 hover:underline"
                >
                  {member.name}
                </a>
              </h3>
              <p className="text-[15px] text-fg-body">{member.bio}</p>
            </article>
          ))}
        </div>
      </SectionRow>
    </div>
  );
}

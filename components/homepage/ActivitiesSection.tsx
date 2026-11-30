import Image from "next/image";
import hustleImg from "@/public/images/hustle.webp";
import chroniclesImg from "@/public/images/chronicles.webp";
import sihImg from "@/public/images/sih.webp";
import opensrcImg from "@/public/images/opensource.webp";
import cybersecImg from "@/public/images/cybersec.webp";
import innovationImg from "@/public/images/innovation.webp";

const activities = [
  {
    title: "CP Contests",
    tag: "PB Hustle",
    img: hustleImg,
    alt: "A computer lab full of students during a PB Hustle contest",
    description:
      "Since 2019, Point Blank has built a strong competitive programming culture. Participation scaled rapidly, with teams qualifying for ICPC Regionals.",
  },
  {
    title: "Development",
    tag: "PB Chronicles",
    img: chroniclesImg,
    alt: "Members at a PB Chronicles workshop",
    description:
      "We host hands-on workshops across web, mobile, DevOps, machine learning, and open source, focused on real skills rather than slides.",
  },
  {
    title: "Hackathons",
    tag: "Smart India Hackathon",
    img: sihImg,
    alt: "A Point Blank team on stage at the Smart India Hackathon 2024 finals",
    description:
      "Point Blank organizes the internal Smart India Hackathon annually, with consistent national qualifications, finals, and wins.",
  },
  {
    title: "Open Source",
    tag: "GSoC",
    img: opensrcImg,
    alt: "A speaker presenting to a full room with hands raised",
    description:
      "Our open-source community has produced GSoC contributors, LFX scholars, and GitHub Externs across global organizations.",
  },
  {
    title: "Cybersecurity",
    tag: "PBCTF",
    img: cybersecImg,
    alt: "A laptop running a PBCTF challenge",
    description:
      "We run hands-on cybersecurity sessions and host PBCTF, an in-house Capture The Flag event with wide campus participation.",
  },
  {
    title: "Innovation",
    tag: "Research",
    img: innovationImg,
    alt: "Two members working on a project at a desk",
    description:
      "From hardware prototypes to published research, we foster a culture of experimentation and innovation beyond the classroom.",
  },
];

export default function ActivitiesSection() {
  return (
    <section id="activities" className="bg-ink py-16 text-white md:py-24">
      <div className="wrap">
        <h2 className="title-section">Activities</h2>
        <ul className="mt-11 grid gap-x-8 gap-y-11 sm:grid-cols-2 md:gap-y-14 lg:grid-cols-3">
          {activities.map(({ title, tag, img, alt, description }) => (
            <li key={title}>
              <Image
                src={img}
                alt={alt}
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 380px"
                className="aspect-4/3 w-full rounded-xs object-cover"
              />
              <h3 className="title-item mt-4.5">{title}</h3>
              <p className="text-sm text-pbgreen">{tag}</p>
              <p className="mt-2.5 text-mist">{description}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

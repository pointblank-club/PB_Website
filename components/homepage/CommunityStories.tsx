import Image from "next/image";
import connect from "@/public/images/connect.webp";
import learn from "@/public/images/learn.webp";
import bored from "@/public/images/bored.webp";

const stories = [
  {
    title: "Connect with other Coders",
    description:
      "Stuck on something and tired of staring at the same error for hours? Just ask. Someone here has probably been through the same thing and can point you in the right direction. Or maybe you just want a second opinion on your code, your project, or an idea you are working on. Share it. Talk it out. You will find people who are figuring things out just like you.",
    image: connect,
    alt: "Members helping each other debug at a row of laptops",
  },
  {
    title: "Want to learn something new?",
    description:
      "Learning here isn’t about following step by step guides or memorizing solutions. It’s about exploring ideas, asking better questions, and figuring things out with people who are on the same path as you. Whether you’re just getting started or trying to level up, there’s always someone around to nudge you in the right direction.",
    image: learn,
    alt: "A member taking notes during a session",
  },
  {
    title: "Feeling bored?",
    description:
      "Hop into a chat, talk random stuff, share memes, or just see what others are up to. You’ll find people planning side projects, playing games, or just hanging out after a long day. It’s more than just code here. It’s a space where you can chill, reset, and enjoy being part of something.",
    image: bored,
    alt: "Members talking around a table between sessions",
  },
];

export default function CommunityStories() {
  return (
    <section
      aria-label="What it is like here"
      className="wrap space-y-14 pb-16 md:space-y-18 md:pb-24"
    >
      {stories.map((story, i) => (
        <article
          key={story.title}
          className={`grid items-center gap-6 md:gap-14 ${i % 2 ? "md:grid-cols-[5fr_7fr]" : "md:grid-cols-[7fr_5fr]"}`}
        >
          <Image
            src={story.image}
            alt={story.alt}
            sizes="(max-width: 768px) 100vw, 680px"
            className={`aspect-3/2 w-full rounded-xs object-cover ${i % 2 ? "md:order-1" : ""}`}
          />
          <div>
            <h3 className="text-[26px] font-medium leading-[1.1] tracking-[-0.04em] md:text-[32px]">
              {story.title}
            </h3>
            <p className="mt-4 text-fg-body">{story.description}</p>
          </div>
        </article>
      ))}
    </section>
  );
}

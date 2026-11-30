import Image from "next/image";
import SectionRow from "@/components/ui/SectionRow";
import missionImg from "@/public/images/mission.webp";
import visionImg from "@/public/images/vision.webp";

export default function MissionVisionSection() {
  return (
    <div id="mission">
      <SectionRow title="Our Mission, together." divider={false}>
        <p className="lede max-w-[46ch]">
          In Point Blank, we believe in the concept of no spoon-feeding. We are
          here to help you learn and grow together. We are a community of
          coders, hackers, developers, and tech enthusiasts passionate about
          technology and learning.
        </p>

        <Image
          src={missionImg}
          alt="Two Point Blank members laughing together at an event"
          sizes="(max-width: 768px) 100vw, 870px"
          className="mt-11 aspect-video w-full rounded-xs object-cover"
        />

        <div className="mt-12 grid gap-12 text-fg-body md:grid-cols-2">
          <div className="space-y-3.5">
            <h3 className="text-[15px] font-medium text-fg">Mission</h3>
            <p>
              We want to create a place where people actually learn instead of
              just following steps. No shortcuts, no spoon feeding. Just
              curiosity, effort, and people helping each other grow.
            </p>
            <p>
              <mark className="box-decoration-clone bg-pbgreen px-1 py-0.5 font-medium text-ink">
                If you are stuck, ask. If you are learning, share. If you are
                building something, show it.
              </mark>
            </p>
            <p>
              The idea is simple. Learn by doing, make mistakes, and figure
              things out together. That is how real progress happens.
            </p>
          </div>
          <div className="space-y-3.5">
            <h3 className="text-[15px] font-medium text-fg">Vision</h3>
            <p>
              We see a community where learning feels normal and not forced. A
              place where beginners can start without hesitation and
              experienced people still find new challenges. Over time, this
              should become more than just a coding space. A group of people
              who build things, share ideas, and keep pushing each other
              forward. Not just better developers, but better thinkers.
            </p>
            <Image
              src={visionImg}
              alt="Members gathered around a laptop working through a problem"
              sizes="(max-width: 768px) 100vw, 420px"
              className="mt-7 aspect-3/2 w-full rounded-xs object-cover"
            />
          </div>
        </div>
      </SectionRow>
    </div>
  );
}

import PageHeader from "@/components/ui/PageHeader";

interface SuccessProps {
  message: string;
  joinLink: string;
}

export default function Success(props: SuccessProps) {
  return (
    <>
      <PageHeader title="Registration Successful!">{props.message}</PageHeader>
      <div className="wrap pb-24 pt-10 md:pt-14">
        <p className="lede max-w-[40ch]">
          Join the WhatsApp Group for further updates immediately.
        </p>
        <a href={props.joinLink} className="btn btn-solid mt-6">
          Join WhatsApp Group!
        </a>
      </div>
    </>
  );
}

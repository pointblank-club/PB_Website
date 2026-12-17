import PageHeader from "@/components/ui/PageHeader";

interface SuccessProps {
  message: string;
  joinLink: string;
}

export default function Success(props: SuccessProps) {
  return (
    <>
      <PageHeader title="Registration Successful!">{props.message}</PageHeader>
      <div className="wrap pt-10 pb-24 md:pt-14">
        <p className="max-w-[40ch] lede">
          Join the WhatsApp Group for further updates immediately.
        </p>
        <a href={props.joinLink} className="mt-6 btn btn-solid">
          Join WhatsApp Group!
        </a>
      </div>
    </>
  );
}

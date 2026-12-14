import Conversation from "@/components/Conversation";

export default async function Page({ params }) {
  const { id } = await params;
  return <Conversation key={id} id={id} admin />;
}

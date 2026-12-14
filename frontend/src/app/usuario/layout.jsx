import Workspace from "@/components/Workspace";

export default function UserLayout({ children }) {
  return <Workspace admin={false}>{children}</Workspace>;
}

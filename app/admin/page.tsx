import { redirect } from "next/navigation";

// /admin 으로 들어오면 글 관리로 보낸다 (로그인 안 했으면 거기서 로그인 화면으로 이동)
export default function page() {
    redirect("/admin/posts");
}

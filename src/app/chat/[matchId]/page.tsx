import { Suspense } from "react";
import { ChatRoom } from "./_components/ChatRoom";

/** C-01 대화방: 첫 마디 도우미, 비밀 오너먼트 단계적 공개, 스캠 경고 */
export default function ChatRoomPage() {
  return (
    <Suspense fallback={null}>
      <ChatRoom />
    </Suspense>
  );
}

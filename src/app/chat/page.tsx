import { Suspense } from "react";
import { RoomList } from "./_components/RoomList";

/** C-01 대화 목록 */
export default function ChatPage() {
  return (
    <Suspense fallback={null}>
      <RoomList />
    </Suspense>
  );
}

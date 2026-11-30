import { Suspense } from 'react';
import { ChatInterface } from '@/components/chat/ChatInterface';

export const metadata = {
  title: 'Kabisado Copilot — Study Workspace',
};

export default function ChatPage() {
  return (
    <div className="flex-1 w-full max-w-[1600px] mx-auto px-3 sm:px-5 lg:px-6 py-3 md:py-4 flex">
      <Suspense
        fallback={
          <div className="h-[calc(100dvh-100px)] w-full border border-border rounded-2xl bg-card animate-pulse" />
        }
      >
        <ChatInterface />
      </Suspense>
    </div>
  );
}

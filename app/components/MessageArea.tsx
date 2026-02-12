import { Message } from "@/lib/types";
import TextBubble from "./TextBubble";
import { useRef } from "react";

/**
 * Props interface for MessageArea component
 */
interface MessageAreaProps {
    messages: Message[];
}

/**
 * MessageArea Component
 * 
 * Displays the conversation messages in a scrollable area.
 * Features:
 * - Reverse chronological display (newest at bottom)
 * - Auto-scroll to latest message
 * - Responsive layout with proper spacing
 */
export default function MessageArea({ messages }: MessageAreaProps) {
    const messagesTopRef = useRef<HTMLDivElement>(null);

    // Reverse messages to show newest at bottom
    const reversedMessages = [...messages].reverse();
    
    // Find the latest assistant message for typewriter effect
    const latestAssistantIdx = reversedMessages.findIndex(m => m.role === 'assistant');
    
    return (
        <div className="flex flex-col-reverse px-40 w-full gap-3 overflow-y-auto pb-32 pt-4">
            {/* Invisible div for scroll positioning */}
            <div ref={messagesTopRef} />
            
            {/* Render messages in reverse order */}
            {reversedMessages.map((item, index) => (
                <div 
                    className={`flex flex-col ${item.role !== 'user' ? '' : 'items-end'}`} 
                    key={index}
                >
                    <TextBubble 
                        message={item}
                        isLatestAssistant={item.role === 'assistant' && index === latestAssistantIdx}
                    />
                </div>
            ))}
        </div>
    );
}
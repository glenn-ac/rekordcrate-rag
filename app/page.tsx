'use client'
import { useState } from "react";
import TextInput from "./components/TextInput";
import MessageArea from "./components/MessageArea";
import { Message } from "@/lib/types";

/**
 * Main Home Page Component
 * 
 * The primary interface for the Rekordcrate LLM chat application.
 * Manages the conversation state and renders the chat interface.
 */
export default function Home() {
    // State to manage the conversation messages
    const [messages, setMessages] = useState<Message[]>([]);

    return (
        <div className="flex flex-col h-full justify-end items-center">
            {/* Input component at the bottom */}
            <TextInput setMessages={setMessages} />
            
            {/* Message display area */}
            <div className="flex overflow-hidden w-full">
                <MessageArea messages={messages} />
            </div>
        </div>
    );
}

'use client'
import { Message } from '@/lib/types';
import { ChevronDown, Paperclip, ArrowUp } from 'lucide-react';
import { useState } from "react";

/**
 * Props interface for TextInput component
 */
interface TextInputProps {
    setMessages: (updater: (prev: Message[]) => Message[]) => void;
}

/**
 * TextInput Component
 * 
 * Handles user input and communication with the backend API.
 * Features:
 * - Auto-expanding textarea
 * - Enter to send (Shift+Enter for new line)
 * - Loading states
 * - Conversation management
 */
export default function TextInput({ setMessages }: TextInputProps) {
    // State for user input and send capability
    const [userQuery, setUserQuery] = useState<string>('');
    const [canSend, setCanSend] = useState(true);

    /**
     * Sends a query to the backend API and updates the conversation
     * @param query - The user's message to send
     */
    const query = async (query: string) => {
        // Prevent empty queries or multiple simultaneous requests
        if (query === '' || !canSend) {
            return;
        }

        // Disable sending to prevent multiple requests
        setCanSend(false);
        setUserQuery('');
        
        // Add user message and loading assistant message to conversation
        setMessages(prevMessages => [
            ...prevMessages,
            {
                content: query,
                role: 'user'
            },
            {
                content: '',
                role: 'assistant',
                loading: true
            }
        ]);

        try {
            // Send request to Python backend
            const res = await fetch('/api/python', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ messages: query, conversationId: 8 })
            });
            
            const data = await res.json();
            const response = data.answer;
            
            // Update conversation with assistant's response
            setMessages(prevMessages => {
                // Remove loading message
                const filtered = prevMessages.filter((msg, idx, arr) => 
                    !(msg.loading && msg.role === 'assistant' && idx === arr.length - 1)
                );
                
                return [
                    ...filtered,
                    {
                        content: response,
                        role: 'assistant',
                    }
                ];
            });
        } catch (err) {
            console.error('Error sending query:', err);
            
            // Handle error by showing error message
            setMessages(prevMessages => {
                const filtered = prevMessages.filter((msg, idx, arr) => 
                    !(msg.loading && msg.role === 'assistant' && idx === arr.length - 1)
                );
                
                return [
                    ...filtered,
                    {
                        content: 'Sorry, something went wrong.',
                        role: 'assistant'
                    }
                ];
            });
        }
        
        // Re-enable sending
        setCanSend(true);
    };

    return (
        <div className='absolute bottom-0 bg-white/50 backdrop-blur-sm w-4/5 px-3 pt-3 pb-2 gap-4 rounded-t-xl border-3 border-[#B0BEC5] border-b-0'>
            {/* Auto-expanding textarea for user input */}
            <textarea
                placeholder='Type your message here...'
                rows={1}
                className="w-full py-2 border-none resize-none mb-1 text-xl text-[#526670] outline-none focus:outline-none max-h-48"
                style={{ minHeight: '40px' }}
                value={userQuery}
                onChange={(e) => {
                    setUserQuery(e.target.value);
                }}
                onKeyDown={async (e) => {
                    // Send on Enter, new line on Shift+Enter
                    if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        await query(userQuery);
                    }
                }}
                onInput={(e: React.FormEvent<HTMLTextAreaElement>) => {
                    // Auto-expand textarea based on content
                    const target = e.currentTarget;
                    target.style.height = 'auto';
                    target.style.height = target.scrollHeight + 'px';
                }}
            />
            
            {/* Bottom toolbar with governance selector and action buttons */}
            <div className="flex flex-row justify-between items-center">
                {/* Governance selector (currently static) */}
                <button className='flex flex-row items-center gap-1'>
                    <div className='font-semibold text-[#526670]'>
                        Music
                    </div>
                    <ChevronDown width={20} height={20} className='mt-1' color="#526670"/>
                </button>
                
                {/* Action buttons */}
                <div className='flex flex-row gap-3'>
                    {/* File attachment button (currently non-functional) */}
                    <button>
                        <Paperclip width={20} height={20} color="#526670"/>
                    </button>
                    
                    {/* Send button */}
                    <button 
                        className={`bg-[#526670] p-1 rounded-lg ${!canSend ? 'opacity-50' : ''}`}
                        onClick={async () => await query(userQuery)}
                        disabled={!canSend}
                    >
                        <ArrowUp width={20} height={20} color="#ffffff"/>
                    </button>
                </div>
            </div>
        </div>
    );
}
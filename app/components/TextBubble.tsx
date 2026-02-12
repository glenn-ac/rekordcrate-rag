import { useEffect, useState } from 'react';
import { Message } from '@/lib/types';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

/**
 * Props interface for TextBubble component
 */
interface TextBubbleProps {
    message: Message;
    isLatestAssistant?: boolean;
}

/**
 * TextBubble Component
 * 
 * Renders individual chat messages with support for:
 * - Markdown rendering
 * - Typewriter effect for assistant messages
 * - Loading animation
 * - Different styling for user vs assistant messages
 */
export default function TextBubble({ message, isLatestAssistant }: TextBubbleProps) {
    // State for typewriter effect and loading animation
    const [displayedText, setDisplayedText] = useState(message.content);
    const [loadingDots, setLoadingDots] = useState(0);

    /**
     * Typewriter effect for assistant messages
     * Animates the text appearance character by character
     */
    useEffect(() => {
        if (message.role === 'assistant' && !message.loading && isLatestAssistant) {
            let i = 0;
            let text = '';
            const batchSize = 8; // Characters to add per interval
            const interval = setInterval(() => {
                text += message.content.slice(i, i + batchSize);
                setDisplayedText(text);
                i += batchSize;
                
                // Stop when all text is displayed
                if (i >= message.content.length) {
                    clearInterval(interval);
                }
            }, 15); // 15ms delay between batches
            
            return () => clearInterval(interval);
        } else {
            // For non-assistant messages or non-latest, show full text immediately
            setDisplayedText(message.content);
        }
    }, [message, isLatestAssistant]);

    /**
     * Loading animation for messages that are still being processed
     */
    useEffect(() => {
        if (message.loading) {
            const interval = setInterval(() => {
                setLoadingDots(dots => (dots + 1) % 4);
            }, 400); // 400ms delay for dot animation
            
            return () => clearInterval(interval);
        }
    }, [message.loading]);

    // Render loading state
    if (message.loading) {
        return (
            <div className="mt-8">
                <div className="font-semibold text-[#526670] text-lg markdown mt-1">
                    <span>Thinking{'.'.repeat(loadingDots)}</span>
                </div>
            </div>
        );
    }

    return (
        <div className={`mt-8 ${message.role !== 'user' ? '' : 'bg-white/60 px-5 py-2 rounded-xl max-w-3/4'}`}>
            <div className="font-semibold text-[#526670] text-lg markdown mt-1">
                <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                        // Custom styling for lists
                        ul: ({ ...props }) => <ul className="list-disc ml-5" {...props} />,
                        ol: ({ ...props }) => <ol className="list-decimal ml-5" {...props} />,
                    }}
                >
                    {displayedText}
                </ReactMarkdown>
            </div>
        </div>
    );
}

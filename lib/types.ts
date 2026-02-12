/**
 * Message type definition for chat messages
 * 
 * Represents a single message in the conversation with:
 * - role: 'user' or 'assistant' to identify the message sender
 * - content: The actual message text
 * - loading: Optional flag to indicate if the message is still being processed
 * - context: Optional map of document sources and their relevant text chunks
 */
export type Message = {
    role: string;
    content: string;
    loading?: boolean;
    context?: Map<string, string[]>;
};
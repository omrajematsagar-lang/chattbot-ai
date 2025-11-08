import React, { useState, useEffect, useRef } from "react";
import "@/App.css";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, Plus, Trash2, Menu } from "lucide-react";
import { Toaster, toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function App() {
  const [conversations, setConversations] = useState([]);
  const [currentConversation, setCurrentConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    loadConversations();
  }, []);

  const loadConversations = async () => {
    try {
      const response = await axios.get(`${API}/conversations`);
      setConversations(response.data);
    } catch (e) {
      console.error("Error loading conversations:", e);
    }
  };

  const loadMessages = async (conversationId) => {
    try {
      const response = await axios.get(`${API}/conversations/${conversationId}/messages`);
      setMessages(response.data);
    } catch (e) {
      console.error("Error loading messages:", e);
    }
  };

  const createNewChat = async () => {
    try {
      const response = await axios.post(`${API}/conversations`, { title: "New Chat" });
      setConversations([response.data, ...conversations]);
      setCurrentConversation(response.data.id);
      setMessages([]);
    } catch (e) {
      console.error("Error creating conversation:", e);
      toast.error("Failed to create new chat");
    }
  };

  const deleteConversation = async (id, e) => {
    e.stopPropagation();
    try {
      await axios.delete(`${API}/conversations/${id}`);
      setConversations(conversations.filter(c => c.id !== id));
      if (currentConversation === id) {
        setCurrentConversation(null);
        setMessages([]);
      }
      toast.success("Chat deleted");
    } catch (e) {
      console.error("Error deleting conversation:", e);
      toast.error("Failed to delete chat");
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!inputMessage.trim() || loading) return;

    const userMessage = inputMessage;
    setInputMessage("");
    setLoading(true);

    // Add user message to UI immediately
    const tempUserMsg = {
      role: "user",
      content: userMessage,
      timestamp: new Date().toISOString()
    };
    setMessages(prev => [...prev, tempUserMsg]);

    try {
      const response = await axios.post(`${API}/chat`, {
        message: userMessage,
        conversation_id: currentConversation
      });

      // Add assistant response
      const assistantMsg = {
        role: "assistant",
        content: response.data.response,
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, assistantMsg]);

      // Update current conversation if new
      if (!currentConversation) {
        setCurrentConversation(response.data.conversation_id);
        await loadConversations();
      }
    } catch (e) {
      console.error("Error sending message:", e);
      toast.error("Failed to send message");
      // Remove the optimistic user message
      setMessages(prev => prev.slice(0, -1));
    } finally {
      setLoading(false);
    }
  };

  const selectConversation = (id) => {
    setCurrentConversation(id);
    loadMessages(id);
  };

  return (
    <div className="app-container" data-testid="chat-app">
      <Toaster position="top-center" />
      
      {/* Sidebar */}
      <div className={`sidebar ${sidebarOpen ? 'open' : 'closed'}`} data-testid="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Omraje AI</h1>
          <Button
            onClick={createNewChat}
            className="new-chat-btn"
            data-testid="new-chat-button"
          >
            <Plus className="w-5 h-5" />
            New Chat
          </Button>
        </div>

        <ScrollArea className="conversations-list">
          {conversations.map((conv) => (
            <div
              key={conv.id}
              className={`conversation-item ${currentConversation === conv.id ? 'active' : ''}`}
              onClick={() => selectConversation(conv.id)}
              data-testid={`conversation-${conv.id}`}
            >
              <span className="conversation-title">{conv.title}</span>
              <button
                className="delete-btn"
                onClick={(e) => deleteConversation(conv.id, e)}
                data-testid={`delete-conversation-${conv.id}`}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </ScrollArea>

        <div className="sidebar-footer">
          <p className="made-with-text" data-testid="branding-text">Made with Omraje</p>
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="chat-container">
        <div className="chat-header">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="menu-toggle"
            data-testid="toggle-sidebar-button"
          >
            <Menu className="w-6 h-6" />
          </Button>
          <h2 className="chat-title">Chat</h2>
        </div>

        <ScrollArea className="messages-area" data-testid="messages-area">
          <div className="messages-container">
            {messages.length === 0 && !currentConversation && (
              <div className="welcome-screen" data-testid="welcome-screen">
                <div className="welcome-content">
                  <h1 className="welcome-title">Welcome to Omraje AI</h1>
                  <p className="welcome-subtitle">Your premium AI assistant, completely free</p>
                  <div className="feature-grid">
                    <div className="feature-card">
                      <div className="feature-icon">💡</div>
                      <div className="feature-text">Powered by GPT-4o</div>
                    </div>
                    <div className="feature-card">
                      <div className="feature-icon">⚡</div>
                      <div className="feature-text">Lightning Fast</div>
                    </div>
                    <div className="feature-card">
                      <div className="feature-icon">🎯</div>
                      <div className="feature-text">Accurate Responses</div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`message ${msg.role}`}
                data-testid={`message-${msg.role}-${idx}`}
              >
                <div className="message-avatar">
                  {msg.role === 'user' ? '👤' : '🤖'}
                </div>
                <div className="message-content">
                  <div className="message-role">{msg.role === 'user' ? 'You' : 'Omraje AI'}</div>
                  <div className="message-text">{msg.content}</div>
                </div>
              </div>
            ))}

            {loading && (
              <div className="message assistant" data-testid="loading-indicator">
                <div className="message-avatar">🤖</div>
                <div className="message-content">
                  <div className="message-role">Omraje AI</div>
                  <div className="typing-indicator">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        <form onSubmit={sendMessage} className="input-area" data-testid="message-form">
          <div className="input-wrapper">
            <Input
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder="Message Omraje AI..."
              className="message-input"
              disabled={loading}
              data-testid="message-input"
            />
            <Button
              type="submit"
              size="icon"
              disabled={!inputMessage.trim() || loading}
              className="send-button"
              data-testid="send-button"
            >
              <Send className="w-5 h-5" />
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default App;
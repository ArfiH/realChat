import {Component, OnInit, ViewChild, ElementRef, AfterViewChecked} from '@angular/core';
import Pusher from 'pusher-js';
import {HttpClient} from '@angular/common/http';
import {environment} from '../environments/environment';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit, AfterViewChecked {
  @ViewChild('messagesContainer') messagesContainer!: ElementRef<HTMLElement>;

  username = 'username';
  message = '';
  messages: { username: string; message: string; createdAt?: string }[] = [];
  errorMessage = '';
  sending = false;
  showScrollToBottom = false;
  private shouldScrollToBottom = false;
  readonly apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {
  }

  isMe(name: string): boolean {
    return (name || '').trim().toLowerCase() === (this.username || '').trim().toLowerCase();
  }

  /** Format message timestamp: "Just now", "2:30 PM", "Yesterday 2:30 PM", or "Jan 15, 2:30 PM". */
  formatMessageTime(isoString?: string): string {
    if (!isoString) return '';
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return '';
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    if (diffSec < 60) return 'Just now';
    if (diffMin < 60 && date.getDate() === now.getDate()) {
      return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    }
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    if (date.getDate() === yesterday.getDate() && date.getMonth() === yesterday.getMonth()) {
      return 'Yesterday ' + date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    }
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ', ' +
      date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }

  /** Avatar URL for a username (same user = same avatar via DiceBear seed). */
  getAvatarUrl(name: string): string {
    const seed = encodeURIComponent((name || 'Anonymous').trim() || 'Anonymous');
    return `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}&size=40`;
  }

  ngOnInit(): void {
    Pusher.logToConsole = true;

    const pusher = new Pusher('25291c0752d6089a660c', {
      cluster: 'eu'
    });

    const channel = pusher.subscribe('chat');
    channel.bind('message', (data: { username: string; message: string; createdAt?: string }) => {
      this.messages.push(data);
      this.shouldScrollToBottom = true;
    });

    this.loadMessages();
  }

  loadMessages(): void {
    this.http.get<{ username: string; message: string; createdAt?: string }[]>(`${this.apiUrl}/api/messages`).subscribe({
      next: (list) => {
        this.messages = list || [];
        this.shouldScrollToBottom = true;
      },
      error: () => {
        // Backend may not be running; keep empty list
      }
    });
  }

  onMessagesScroll(): void {
    const el = this.messagesContainer?.nativeElement;
    if (!el) return;
    const threshold = 80;
    this.showScrollToBottom = el.scrollHeight - el.scrollTop - el.clientHeight > threshold;
  }

  scrollToBottom(): void {
    const el = this.messagesContainer?.nativeElement;
    if (el) {
      el.scrollTop = el.scrollHeight;
      this.showScrollToBottom = false;
    }
  }

  ngAfterViewChecked(): void {
    if (this.shouldScrollToBottom && this.messagesContainer?.nativeElement) {
      const el = this.messagesContainer.nativeElement;
      el.scrollTop = el.scrollHeight;
      this.shouldScrollToBottom = false;
    }
  }

  submit(): void {
    const username = this.username.trim();
    const message = this.message.trim();
    if (!message || this.sending) return;

    this.errorMessage = '';
    this.sending = true;
    this.http.post<{ username: string; message: string; createdAt?: string }>(`${this.apiUrl}/api/messages`, {
      username: username || 'Anonymous',
      message
    }).subscribe({
      next: (data) => {
        this.messages.push(data);
        this.message = '';
        this.shouldScrollToBottom = true;
        this.sending = false;
      },
      error: () => {
        this.errorMessage = `Could not send. Is the server running at ${this.apiUrl}?`;
        this.messages.push({ username: username || 'Anonymous', message, createdAt: new Date().toISOString() });
        this.message = '';
        this.shouldScrollToBottom = true;
        this.sending = false;
      }
    });
  }
}

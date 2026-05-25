import { HttpClient } from '@angular/common/http';
import { Component, OnInit, viewChild } from '@angular/core';
import { NgbModal, NgbModalModule, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { MarkdownModule } from 'ngx-markdown';

interface WhatsNewArticle {
  id: string;
  category: string;
  readTime: string;
  title: string;
  summary: string;
  publishedOn: string;
}

@Component({
  selector: 'app-whats-new-sidebar',
  templateUrl: './whats-new-sidebar.component.html',
  styleUrls: ['./whats-new-sidebar.component.scss'],
  imports: [MarkdownModule, NgbModalModule, TranslateModule]
})
export class WhatsNewSidebarComponent implements OnInit {
  readonly allArticlesModal = viewChild<any>('allArticlesModal');

  public readonly markdownPath = 'assets/data/whats-new.md';
  public markdownContent = '';
  public remainingMarkdownContent = '';
  public topArticles: WhatsNewArticle[] = [];
  public loading = false;
  public loadingError = '';
  public modalRef?: NgbModalRef;

  constructor(
    private http: HttpClient,
    private modalService: NgbModal
  ) {}

  ngOnInit(): void {
    this.loadWhatsNewContent();
  }

  loadWhatsNewContent(): void {
    this.loading = true;
    this.loadingError = '';

    this.http.get(this.markdownPath, { responseType: 'text' }).subscribe({
      next: (markdown) => {
        this.markdownContent = markdown;
        const articleBlocks = this.getArticleBlocks(markdown);
        this.topArticles = this.parseArticlesFromMarkdown(markdown).slice(0, 3);
        this.remainingMarkdownContent = this.formatModalMarkdown(
          this.extractRemainingMarkdown(markdown, articleBlocks, 3)
        );
      },
      error: () => {
        this.loadingError = 'Could not load latest updates at this time.';
      },
      complete: () => {
        this.loading = false;
      }
    });
  }

  showAllArticles(event: Event): void {
    event.preventDefault();

    const modal = this.allArticlesModal();
    if (!modal) {
      return;
    }

    this.modalRef = this.modalService.open(modal, {
      size: 'lg',
      scrollable: true,
      centered: true
    });
  }

  closeModal(): void {
    this.modalRef?.close();
  }

  private parseArticlesFromMarkdown(markdown: string): WhatsNewArticle[] {
    const blocks = this.getArticleBlocks(markdown);

    return blocks
      .map((block, index) => this.parseArticleBlock(block, index))
      .filter((article): article is WhatsNewArticle => article !== null);
  }

  private getArticleBlocks(markdown: string): string[] {
    const sectionRegex = /^##\s+.+(?:\r?\n[\s\S]*?)(?=^##\s+|\Z)/gm;
    return markdown.match(sectionRegex) || [];
  }

  private extractRemainingMarkdown(markdown: string, blocks: string[], shownCount: number): string {
    if (blocks.length <= shownCount) {
      return markdown;
    }

    const firstBlockStart = markdown.indexOf(blocks[0]);
    const intro = firstBlockStart > 0 ? markdown.slice(0, firstBlockStart).trim() : '';
    const remainingBlocks = blocks.slice(shownCount).join('\n\n').trim();

    return [intro, remainingBlocks].filter(Boolean).join('\n\n');
  }

  private parseArticleBlock(block: string, index: number): WhatsNewArticle | null {
    const lines = block.split(/\r?\n/);
    const titleLine = lines.find(line => line.trim().startsWith('## '));

    if (!titleLine) {
      return null;
    }

    const title = titleLine.replace(/^##\s+/, '').trim();
    const category = this.extractMetaField(block, 'Category') || 'Update';
    const publishedOn = this.extractMetaField(block, 'Published On') || this.extractMetaField(block, 'Published') || 'Recently';
    const readTime = this.extractMetaField(block, 'Read Time') || this.estimateReadTime(block);
    const summary = this.extractSummary(block);

    return {
      id: `${index}-${title}`,
      title,
      category,
      publishedOn,
      readTime,
      summary
    };
  }

  private extractMetaField(block: string, field: string): string {
    const regex = new RegExp(`^(?:-|\\*)?\\s*${field}:\\s*(.+)$`, 'im');
    const match = block.match(regex);
    return match?.[1]?.trim() || '';
  }

  private extractSummary(block: string): string {
    const withoutTitle = block.replace(/^##\s+.+$/m, '');
    const withoutMeta = withoutTitle
      .replace(/^(?:-|\*)?\s*(Category|Read Time|Published On|Published):\s*.+$/gim, '')
      .replace(/^---$/gm, '')
      .trim();

    const firstParagraph = withoutMeta.split(/\r?\n\s*\r?\n/).find(part => part.trim().length > 0);
    return (firstParagraph || 'More details available in the full update.').trim();
  }

  private estimateReadTime(block: string): string {
    const words = block
      .replace(/^##\s+.+$/m, '')
      .replace(/^(?:-|\*)?\s*(Category|Read Time|Published On|Published):\s*.+$/gim, '')
      .trim()
      .split(/\s+/)
      .filter(Boolean).length;

    const minutes = Math.max(1, Math.ceil(words / 220));
    return `${minutes} min read`;
  }

  private formatModalMarkdown(markdown: string): string {
    // Render metadata as explicit line items so they do not collapse into one paragraph.
    return markdown.replace(
      /^(?:-|\*)?\s*(Category|Read Time|Published On|Published):\s*(.+)$/gim,
      '- **$1:** $2'
    );
  }
}

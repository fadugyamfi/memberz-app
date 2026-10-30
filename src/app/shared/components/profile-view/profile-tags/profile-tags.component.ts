import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgSelectModule } from '@ng-select/ng-select';
import { TranslateModule } from '@ngx-translate/core';
import { OrganisationMember } from '../../../model/api/organisation-member';
import { Tag } from '../../../model/api/tag';
import { OrganisationMemberService } from '../../../services/api/organisation-member.service';
import { TagService } from '../../../services/api/tag.service';
import { EventsService } from '../../../services/events.service';

interface TagOption {
  id: number;
  name: string;
  tag?: Tag;
}

@Component({
  selector: 'app-profile-tags',
  templateUrl: './profile-tags.component.html',
  styleUrls: ['./profile-tags.component.scss'],
  imports: [FormsModule, NgSelectModule, TranslateModule]
})
export class ProfileTagsComponent implements OnInit, OnDestroy {

  public mbsp!: OrganisationMember;
  public tags: Tag[] = [];
  public tagOptions: TagOption[] = [];
  public selectedTags: TagOption[] = [];
  public tagsFocused = false;
  private pendingTagName = '';
  public editing = false;

  constructor(
    public membershipService: OrganisationMemberService,
    public tagService: TagService,
    public events: EventsService
  ) { }

  ngOnInit(): void {
    this.setupEvents();
  }

  startEditing(): void {
    this.editing = true;

    if (!this.tagOptions.length) {
      this.loadTags();
    }
  }

  ngOnDestroy(): void {
    this.events.off('OrganisationMember:updated');
    this.events.off('Tag:created');
    this.events.off('Tag:create:error');
  }

  @Input()
  set membership(value: OrganisationMember) {
    this.mbsp = value;
    this.selectedTags = (value?.tags || []).map((tag: Tag) => this.toOption(tag));
  }

  get membership(): OrganisationMember {
    return this.mbsp;
  }

  loadTags(): void {
    this.tagService.findMembershipTags(this.membership?.organisation_id).subscribe((tags) => {
      this.tags = tags;
      this.tagOptions = tags.map(tag => this.toOption(tag));
      this.selectedTags = (this.membership?.tags || []).map((tag: Tag) => this.toOption(tag));
    });
  }

  setupEvents(): void {
    this.events.on('OrganisationMember:updated', (membership: OrganisationMember) => {
      if (membership?.id !== this.membership?.id) {
        return;
      }

      this.mbsp = membership;
      this.selectedTags = (membership.tags || []).map((tag: Tag) => this.toOption(tag));
    });
    this.events.on('Tag:created', (tag: Tag) => {
      if (!this.pendingTagName || this.tagName(tag).toLowerCase() !== this.pendingTagName.toLowerCase()) {
        return;
      }

      const option = this.toOption(tag);
      this.tags = [...this.tags, tag];
      this.tagOptions = [...this.tagOptions, option];
      this.selectedTags = [
        ...this.selectedTags.filter(selected => !this.matchesPendingTag(selected)),
        option
      ];
      this.pendingTagName = '';
      this.saveTags(this.selectedTags);
    });
    this.events.on('Tag:create:error', () => {
      if (!this.pendingTagName) {
        return;
      }

      // Drop the placeholder chip ng-select added optimistically so a failed
      // create doesn't leave an id-less entry stuck in selectedTags forever
      // (onTagsChange refuses to save while any selected tag lacks an id).
      this.selectedTags = this.selectedTags.filter(selected => !this.matchesPendingTag(selected));
      this.pendingTagName = '';
    });
  }

  private matchesPendingTag(option: TagOption): boolean {
    return !option.id && option.name.trim().toLowerCase() === this.pendingTagName.toLowerCase();
  }

  onTagFocus(): void {
    this.tagsFocused = true;
  }

  onTagBlur(): void {
    this.tagsFocused = false;
    this.editing = false;

    // A tag is being created; Tag:created saves everything once it has an id.
    if (this.pendingTagName) {
      return;
    }

    this.saveTags(this.selectedTags);
  }

  onTagsChange(tags: TagOption[]): void {
    if (tags.some(tag => typeof tag === 'string' || !tag?.id)) {
      return;
    }

    // this.saveTags(tags);
  }

  onAddTag(value: string | TagOption): void {
    // ng-select's (add) event does not emit the raw search term here: since
    // items are objects (bindLabel="name", not the default "label"), it is
    // not treated as a primitive list, so it emits the `{name}`-shaped object
    // it just created rather than a string.
    const name = typeof value === 'string' ? value : value?.name;
    const trimmedName = (name || '').trim();
    if (!trimmedName) {
      return;
    }

    const existing = this.tagOptions.find(tag => tag.name.toLowerCase() === trimmedName.toLowerCase());
    if (existing) {
      return;
    }

    this.pendingTagName = trimmedName;
    this.tagService.create(new Tag({
      organisation_id: this.membership.organisation_id,
      name: trimmedName,
      type: 'membership'
    }));
  }

  tagName(tag: Tag): string {
    if (typeof tag.name === 'string') {
      return tag.name;
    }

    const names = tag.name as Record<string, string>;
    return names?.en || Object.values(names || {})[0] || String(tag.slug || '');
  }

  private toOption(tag: Tag): TagOption {
    return {
      id: Number(tag.id),
      name: this.tagName(tag),
      tag
    };
  }

  private saveTags(tags: TagOption[]): void {
    // Backend validates each `tags.*` entry as a string, so numeric ids must be stringified.
    const tagIds = [...new Set(tags.map(tag => Number(tag.id)).filter(id => Number.isFinite(id)))].map(String);

    const savedIds = (this.mbsp?.tags || []).map((tag: Tag) => String(tag.id)).sort();
    if (tagIds.length === savedIds.length && [...tagIds].sort().every((id, i) => id === savedIds[i])) {
      return;
    }

    const membership = new OrganisationMember({ ...this.membership, tags: tagIds });
    // Not triggering OrganisationMember:updated: profile-view reloads the
    // profile on it, which resets the active tab. Sync the saved tags into
    // the shared membership instead so later rebinds don't revert them.
    this.membershipService.update(membership, {}, {
      triggerEvent: false,
      onSuccess: (saved) => {
        if (this.mbsp) {
          this.mbsp.tags = saved.tags;
        }
        this.selectedTags = (saved.tags || []).map((tag: Tag) => this.toOption(tag));
      }
    });
  }

  compareTags(a: TagOption, b: TagOption): boolean {
    return Number(a.id) === Number(b.id);
  }
}
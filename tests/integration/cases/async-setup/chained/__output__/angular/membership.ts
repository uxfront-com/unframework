import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import { loadTeam, loadUser } from "./api";
import {
  Component,
  DestroyRef,
  ElementRef,
  type OnInit,
  PendingTasks,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from "@angular/core";

@Component({
  selector: "uf-membership",
  imports: [ScopeAttributes, Fallthrough],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'", "[attr.id]": "null" },
  preserveWhitespaces: false,
  template: `
    @if (resolved()) {
      @let summary = this.summary();
      <p
        class="membership"
        role="status"
        [class]="this.class()"
        [style]="this.style()"
        [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
        [ufScope]="this.host"
        #ufElement
      >{{ summary }}</p>
    }
  `,
})
export default class Membership implements OnInit {
  readonly id = input.required<string>();
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly ufElement = viewChild<ElementRef<HTMLParagraphElement>>("ufElement");
  private readonly pendingTasks = inject(PendingTasks);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly resolved = signal(false);
  private user!: Awaited<ReturnType<typeof this.initialUser>>;
  private team!: Awaited<ReturnType<typeof this.initialTeam>>;
  protected readonly summary = computed(() => `${this.user.name} is in ${this.team.name}`);

  ngOnInit(): void {
    this.pendingTasks.run(async () => {
      this.user = await this.initialUser();
      this.team = await this.initialTeam();

      // Destroyed while it waited: the rest of the setup never runs.
      if (this.destroyRef.destroyed) return;

      this.resolved.set(true);
    });
  }

  private initialUser() {
    return loadUser(this.id());
  }

  private initialTeam() {
    return loadTeam(this.user.teamId);
  }
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}

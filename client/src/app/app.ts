import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, computed, HostListener, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';

interface FoundationModel {
  modelId: string;
  modelName?: string | null;
  providerName?: string | null;
  inputModalities?: string[] | null;
  outputModalities?: string[] | null;
  responseStreamingSupported?: boolean;
  customizationsSupported?: string[] | null;
  inferenceTypesSupported?: string[] | null;
  modelLifecycle?: { status?: string } | null;
}

type ModelCategory = 'ALL' | 'TEXT' | 'IMAGE' | 'EMBEDDING' | 'VIDEO';

@Component({
  selector: 'app-root',
  imports: [DatePipe, FormsModule],
  templateUrl: './app.html',
})
export class App implements OnInit {
  private readonly http = inject(HttpClient);

  protected readonly models = signal<FoundationModel[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly search = signal('');
  protected readonly activeCategory = signal<ModelCategory>('ALL');
  protected readonly selectedProvider = signal('ALL');
  protected readonly selectedModel = signal<FoundationModel | null>(null);
  protected readonly lastUpdated = signal<Date | null>(null);

  protected readonly categories: { label: string; value: ModelCategory }[] = [
    { label: 'All models', value: 'ALL' },
    { label: 'Text', value: 'TEXT' },
    { label: 'Image', value: 'IMAGE' },
    { label: 'Embeddings', value: 'EMBEDDING' },
    { label: 'Video', value: 'VIDEO' },
  ];

  protected readonly providers = computed(() =>
    Array.from(
      new Set(
        this.models()
          .map((model) => model.providerName)
          .filter((provider): provider is string => Boolean(provider)),
      ),
    ).sort((a, b) => a.localeCompare(b)),
  );

  protected readonly filteredModels = computed(() => {
    const query = this.search().trim().toLowerCase();
    const category = this.activeCategory();
    const provider = this.selectedProvider();

    return this.models().filter((model) => {
      const matchesSearch =
        !query ||
        [model.modelName, model.modelId, model.providerName]
          .some((value) => value?.toLowerCase().includes(query));
      const matchesProvider = provider === 'ALL' || model.providerName === provider;
      const modalities = this.modalitiesFor(model);
      const matchesCategory = category === 'ALL' || modalities.includes(category);

      return matchesSearch && matchesProvider && matchesCategory;
    });
  });

  protected readonly streamingCount = computed(
    () => this.models().filter((model) => model.responseStreamingSupported).length,
  );

  ngOnInit(): void {
    this.loadModels();
  }

  protected loadModels(): void {
    this.loading.set(true);
    this.error.set(null);

    this.http
      .get<FoundationModel[]>('/api/bedrock/models')
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (models) => {
          this.models.set(models);
          this.lastUpdated.set(new Date());
        },
        error: () => {
          this.error.set(
            'We couldn’t reach the model catalog. Check that the Bedrock API is running, then try again.',
          );
        },
      });
  }

  protected modelName(model: FoundationModel): string {
    return model.modelName || model.modelId;
  }

  protected providerName(model: FoundationModel): string {
    return model.providerName || 'Unknown provider';
  }

  protected modalitiesFor(model: FoundationModel): ModelCategory[] {
    const modalities = [...(model.inputModalities ?? []), ...(model.outputModalities ?? [])]
      .map((modality) => modality.toUpperCase());
    const categories: ModelCategory[] = [];

    if (modalities.includes('TEXT')) categories.push('TEXT');
    if (modalities.includes('IMAGE')) categories.push('IMAGE');
    if (modalities.includes('EMBEDDING')) categories.push('EMBEDDING');
    if (modalities.includes('VIDEO')) categories.push('VIDEO');

    return categories;
  }

  protected modalitySummary(model: FoundationModel): string {
    const input = model.inputModalities?.join(', ') || '—';
    const output = model.outputModalities?.join(', ') || '—';
    return `${input}  →  ${output}`;
  }

  protected closeDetails(): void {
    this.selectedModel.set(null);
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    this.closeDetails();
  }
}

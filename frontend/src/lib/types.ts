// Hand-written mirrors of the Pydantic models in backend/models — nothing infers across the HTTP boundary.
export interface CatalogItem {
  source: string; // modrinth | curseforge | github
  source_id: string;
  slug: string;
  title: string;
  description: string;
  author: string;
  icon_url: string | null;
  downloads: number;
  stars: number;
  loaders: string[];
  game_versions: string[];
  kind: string; // mod | modpack | addon
  updated_at: string | null;
  project_url: string | null;
}

export interface CatalogFile {
  file_id: string;
  filename: string;
  display_name: string;
  size: number;
  game_versions: string[];
  loaders: string[];
  release_type: string;
  date: string | null;
  direct_url: string | null;
}

export interface CatalogDetail {
  item: CatalogItem;
  description: string;
  files: CatalogFile[];
}

export interface SearchResult {
  hits: CatalogItem[];
  total: number;
  offset: number;
  limit: number;
}

export interface SourcesStatus {
  modrinth: boolean;
  curseforge: boolean;
  github: boolean;
}

export interface LibraryItem {
  id: string;
  source: string;
  source_id: string;
  kind: string;
  slug: string;
  title: string;
  icon_url: string | null;
  loaders: string[];
  latest_filename: string;
  latest_file_id: string;
  project_url: string | null;
  status: string; // pendente | baixado
  created_at: string;
  updated_at: string;
}

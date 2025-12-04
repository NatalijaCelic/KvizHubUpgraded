import React, { ChangeEvent, FormEvent } from "react";

type Props = {
  category: string;
  difficulty: string;
  q: string;
  categories: string[];
  onChange: (field: "category" | "difficulty" | "q", value: string) => void;
  onSubmit: (e: FormEvent) => void;        
  onClear: () => void;
};

export default function FilterBar({
  category, difficulty, q, categories, onChange, onSubmit, onClear,
}: Props) {
  return (
    <form className="row g-2 align-items-end mb-3" onSubmit={onSubmit}>
      <div className="col-12 col-md-4">
        <label className="form-label">Category</label>
        <select
          className="form-select"
          value={category}
          onChange={(e: ChangeEvent<HTMLSelectElement>) => onChange("category", e.target.value)}
        >
          <option value="">All</option>
          {categories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      <div className="col-12 col-md-3">
        <label className="form-label">Difficulty Level</label>
        <select
          className="form-select"
          value={difficulty}
          onChange={(e) => onChange("difficulty", e.target.value)}
        >
          <option value="">All</option>
          <option value="easy">Easy</option>
          <option value="medium">Medium</option>
          <option value="hard">Hard</option>
        </select>
      </div>

      <div className="col-12 col-md-4">
        <label className="form-label">Search</label>
        <input
          className="form-control"
          placeholder="for example JavaScript"
          value={q}
          onChange={(e) => onChange("q", e.target.value)}
        />
      </div>

      <div className="col-12 col-md-1 d-grid">
        <button type="submit" className="btn btn-primary">Filter</button>
      </div>

      <div className="col-12 mt-2">
        <button type="button" className="btn btn-link p-0" onClick={onClear}>
          Reset filter
        </button>
      </div>
    </form>
  );
}

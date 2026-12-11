function Loader() {
  return (
    <div className="flex items-center justify-center gap-3 py-12 text-sm text-ink-soft" role="status">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" />
      Loading…
    </div>
  );
}

export default Loader;

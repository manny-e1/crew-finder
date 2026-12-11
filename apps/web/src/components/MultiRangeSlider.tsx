function MultiRangeSlider() {
  return (
    <div className="flex items-center gap-3">
      <input
        className="w-full accent-brand-600"
        type="range"
        name="minmax"
        id="minmax"
        min="0"
        max="100"
      />
      <input
        className="w-full accent-brand-600"
        type="range"
        name="minmaxx"
        id="minmaxx"
        min="0"
        max="100"
      />
    </div>
  );
}

export default MultiRangeSlider;

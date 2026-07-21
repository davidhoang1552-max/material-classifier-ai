'use client';

import React, { useRef, useState, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { InfiniteSlider } from '@/components/ui/infinite-slider';
import { ProgressiveBlur } from '@/components/ui/progressive-blur';
import { cn } from '@/lib/utils';
import { Menu, X, Upload, Zap, RotateCcw, Recycle } from 'lucide-react';
import { useScroll, motion, AnimatePresence } from 'framer-motion';
import * as tf from '@tensorflow/tfjs';

// ─── Types ───────────────────────────────────────────────────────────────────

const LABELS = ['Metal', 'Glass', 'Paper', 'Plastic'] as const;
type Label = (typeof LABELS)[number];

const MATERIAL_META: Record<Label, { emoji: string; color: string; bg: string; border: string }> = {
  Metal:   { emoji: '🔩', color: '#94a3b8', bg: 'rgba(148,163,184,0.1)',  border: 'rgba(148,163,184,0.25)' },
  Glass:   { emoji: '🫙', color: '#38bdf8', bg: 'rgba(56,189,248,0.1)',   border: 'rgba(56,189,248,0.25)'  },
  Paper:   { emoji: '📄', color: '#fbbf24', bg: 'rgba(251,191,36,0.1)',   border: 'rgba(251,191,36,0.25)'  },
  Plastic: { emoji: '🧴', color: '#a78bfa', bg: 'rgba(167,139,250,0.1)',  border: 'rgba(167,139,250,0.25)' },
};

const MATERIAL_FACTS = [
  { icon: '🔩', label: 'Metal'   },
  { icon: '🫙', label: 'Glass'   },
  { icon: '📄', label: 'Paper'   },
  { icon: '🧴', label: 'Plastic' },
  { icon: '♻',  label: 'Recycle' },
  { icon: '🌱', label: 'Green'   },
  { icon: '💡', label: 'AI'      },
  { icon: '🔍', label: 'Detect'  },
];

// ─── Nav ─────────────────────────────────────────────────────────────────────

const menuItems = [
  { name: 'Classify', href: '#classifier' },
  { name: 'About',    href: '#about'      },
  { name: 'GitHub',   href: 'https://github.com/davidhoang1552-max/material-classifier-ai', target: '_blank' },
];

function HeroHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { scrollYProgress } = useScroll();

  useEffect(() => {
    const unsub = scrollYProgress.on('change', (v) => setScrolled(v > 0.02));
    return () => unsub();
  }, [scrollYProgress]);

  return (
    <header>
      <nav
        data-state={menuOpen ? 'active' : undefined}
        className="group fixed z-20 w-full pt-2"
      >
        <div
          className={cn(
            'mx-auto max-w-7xl rounded-3xl px-6 transition-all duration-300 lg:px-12',
            scrolled && 'bg-background/60 backdrop-blur-2xl shadow-sm'
          )}
        >
          <motion.div
            className={cn(
              'relative flex flex-wrap items-center justify-between gap-6 py-3 duration-200 lg:gap-0 lg:py-6',
              scrolled && 'lg:py-4'
            )}
          >
            {/* Logo */}
            <div className="flex w-full items-center justify-between gap-12 lg:w-auto">
              <a href="/" className="flex items-center gap-2" aria-label="Home">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-400 text-base">
                  <Recycle className="h-4 w-4 text-white" />
                </div>
                <span className="text-sm font-bold tracking-tight">MaterialAI</span>
              </a>

              {/* Mobile toggle */}
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                aria-label={menuOpen ? 'Close Menu' : 'Open Menu'}
                className="relative z-20 -m-2.5 -mr-4 block cursor-pointer p-2.5 lg:hidden"
              >
                <Menu className="group-data-[state=active]:opacity-0 m-auto size-6 duration-200" />
                <X className="group-data-[state=active]:opacity-100 absolute inset-0 m-auto size-6 opacity-0 duration-200" />
              </button>

              {/* Desktop links */}
              <ul className="hidden gap-8 text-sm lg:flex">
                {menuItems.map((item) => (
                  <li key={item.name}>
                    <a
                      href={item.href}
                      target={item.target}
                      rel={item.target ? 'noopener noreferrer' : undefined}
                      className="text-muted-foreground hover:text-foreground block duration-150"
                    >
                      {item.name}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* CTA + mobile menu */}
            <div className="bg-background group-data-[state=active]:block lg:group-data-[state=active]:flex mb-6 hidden w-full flex-wrap items-center justify-end space-y-8 rounded-3xl border p-6 shadow-2xl shadow-zinc-300/20 md:flex-nowrap lg:m-0 lg:flex lg:w-fit lg:gap-6 lg:space-y-0 lg:border-transparent lg:bg-transparent lg:p-0 lg:shadow-none dark:shadow-none">
              <div className="lg:hidden">
                <ul className="space-y-6 text-base">
                  {menuItems.map((item) => (
                    <li key={item.name}>
                      <a
                        href={item.href}
                        target={item.target}
                        rel={item.target ? 'noopener noreferrer' : undefined}
                        className="text-muted-foreground hover:text-foreground block duration-150"
                        onClick={() => setMenuOpen(false)}
                      >
                        {item.name}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
              <Button asChild size="sm" className="rounded-full">
                <a href="#classifier">Try It Now</a>
              </Button>
            </div>
          </motion.div>
        </div>
      </nav>
    </header>
  );
}

// ─── Result bar ───────────────────────────────────────────────────────────────

function ProbBar({ label, prob, isTop, delay }: { label: Label; prob: number; isTop: boolean; delay: number }) {
  const meta = MATERIAL_META[label];
  const pct = (prob * 100).toFixed(1);

  return (
    <motion.div
      className="grid items-center gap-3"
      style={{ gridTemplateColumns: '72px 1fr 52px' }}
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay, duration: 0.3 }}
    >
      <span
        className={cn('flex items-center gap-1.5 text-xs font-semibold', isTop ? 'text-foreground' : 'text-muted-foreground')}
      >
        <span className="inline-block h-2 w-2 shrink-0 rounded-full" style={{ background: meta.color }} />
        {label}
      </span>
      <div className="h-2 overflow-hidden rounded-full border border-border bg-muted">
        <motion.div
          className="h-full rounded-full"
          style={{ background: meta.color }}
          initial={{ width: 0 }}
          animate={{ width: `${prob * 100}%` }}
          transition={{ delay: delay + 0.1, duration: 0.7, ease: [0.34, 1.56, 0.64, 1] }}
        />
      </div>
      <span className={cn('text-right text-xs font-semibold tabular-nums', isTop ? 'text-foreground' : 'text-muted-foreground')}>
        {pct}%
      </span>
    </motion.div>
  );
}

// ─── Main classifier section ──────────────────────────────────────────────────

function ClassifierSection() {
  const [model, setModel] = useState<tf.LayersModel | null>(null);
  const [modelStatus, setModelStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [inputSize, setInputSize] = useState(224);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [probs, setProbs] = useState<number[] | null>(null);
  const [inferring, setInferring] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    tf.loadLayersModel('/tfjs_model/model.json')
      .then((m) => {
        setModel(m);
        const shape = m.inputs[0].shape;
        if (shape && shape[1]) setInputSize(shape[1] as number);
        setModelStatus('ready');
      })
      .catch(() => setModelStatus('error'));
  }, []);

  const handleFile = useCallback((f: File) => {
    if (!f.type.startsWith('image/')) { setError('Please upload a valid image file.'); return; }
    setError(null);
    setFile(f);
    setPreviewUrl(URL.createObjectURL(f));
    setProbs(null);
  }, []);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  };

  const runInference = async () => {
    if (!model || !imgRef.current) return;
    setInferring(true);
    setError(null);
    try {
      const tensor = tf.tidy(() =>
        tf.browser.fromPixels(imgRef.current!)
          .resizeBilinear([inputSize, inputSize])
          .toFloat()
          .div(255)
          .expandDims(0)
      );
      const output = model.predict(tensor) as tf.Tensor;
      const data = await output.data();
      tensor.dispose();
      output.dispose();
      setProbs(Array.from(data));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Inference failed.');
    } finally {
      setInferring(false);
    }
  };

  const clear = () => {
    setFile(null);
    setPreviewUrl(null);
    setProbs(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const topIdx = probs ? probs.indexOf(Math.max(...probs)) : -1;
  const topLabel = topIdx >= 0 ? LABELS[topIdx] : null;
  const topMeta = topLabel ? MATERIAL_META[topLabel] : null;

  return (
    <section id="classifier" className="bg-background py-24">
      <div className="mx-auto max-w-7xl px-6 lg:px-12">
        {/* Header */}
        <div className="mb-12 text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-border bg-muted px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            <span
              className={cn(
                'h-1.5 w-1.5 rounded-full',
                modelStatus === 'ready' ? 'bg-emerald-400' :
                modelStatus === 'error' ? 'bg-red-400' : 'bg-amber-400 animate-pulse'
              )}
            />
            {modelStatus === 'ready' ? 'Model Ready' : modelStatus === 'error' ? 'Model Error' : 'Loading Model…'}
          </div>
          <h2 className="text-4xl font-bold tracking-tight md:text-5xl">Classify a Material</h2>
          <p className="mt-4 text-muted-foreground">
            Upload a photo. Inference runs entirely in the browser — nothing is uploaded to any server.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-2 lg:items-start">
          {/* Upload zone */}
          <div>
            <div
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => !previewUrl && fileInputRef.current?.click()}
              className={cn(
                'relative flex aspect-square cursor-pointer flex-col items-center justify-center overflow-hidden rounded-3xl border-2 border-dashed transition-all duration-200',
                dragOver ? 'border-primary bg-primary/5 scale-[1.01]' : 'border-border bg-muted/30 hover:bg-muted/60 hover:border-primary/40',
                previewUrl && 'cursor-default border-solid border-border'
              )}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => { if (e.target.files?.[0]) handleFile(e.target.files[0]); }}
              />

              {previewUrl ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    ref={imgRef}
                    src={previewUrl}
                    alt="Uploaded material"
                    className="h-full w-full object-cover"
                    crossOrigin="anonymous"
                  />
                  {/* Overlay with filename */}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-4">
                    <p className="truncate text-xs font-medium text-white/80">{file?.name}</p>
                  </div>
                  {/* Result badge */}
                  {topLabel && topMeta && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="absolute right-3 top-3 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold shadow-lg"
                      style={{ background: topMeta.bg, border: `1px solid ${topMeta.border}`, color: topMeta.color }}
                    >
                      <span>{topMeta.emoji}</span>
                      <span>{topLabel}</span>
                    </motion.div>
                  )}
                </>
              ) : (
                <div className="flex flex-col items-center gap-4 text-center px-8">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500/20 to-cyan-400/20 border border-border">
                    <Upload className="h-7 w-7 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">Drop an image here</p>
                    <p className="mt-1 text-xs text-muted-foreground">JPG, PNG or WEBP — processed on your device</p>
                  </div>
                  <Button variant="outline" size="sm" className="rounded-full pointer-events-none">
                    Browse Files
                  </Button>
                </div>
              )}
            </div>

            {/* Action buttons */}
            {previewUrl && (
              <div className="mt-4 flex gap-3">
                <Button
                  className="h-12 flex-1 rounded-full text-sm font-bold"
                  disabled={!model || inferring || modelStatus !== 'ready'}
                  onClick={runInference}
                >
                  {inferring ? (
                    <><span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />Analyzing…</>
                  ) : (
                    <><Zap className="mr-2 h-4 w-4" />Classify Material</>
                  )}
                </Button>
                <Button variant="outline" size="icon" className="h-12 w-12 shrink-0 rounded-full" onClick={clear}>
                  <RotateCcw className="h-4 w-4" />
                </Button>
              </div>
            )}

            {!previewUrl && (
              <Button
                className="mt-4 h-12 w-full rounded-full text-sm font-bold"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="mr-2 h-4 w-4" />
                Choose Image
              </Button>
            )}

            {error && (
              <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-400">
                {error}
              </div>
            )}
          </div>

          {/* Results panel */}
          <div className="flex flex-col gap-4">
            <AnimatePresence mode="wait">
              {!probs && !inferring && (
                <motion.div
                  key="idle"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex flex-col items-center justify-center gap-6 rounded-3xl border border-dashed border-border bg-muted/20 py-24 text-center"
                >
                  <div className="text-4xl">🔍</div>
                  <div>
                    <p className="text-sm font-semibold">No results yet</p>
                    <p className="mt-1 text-xs text-muted-foreground">Upload an image and click Classify Material</p>
                  </div>
                </motion.div>
              )}

              {inferring && (
                <motion.div
                  key="loading"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex flex-col items-center justify-center gap-4 rounded-3xl border border-border bg-muted/20 py-24"
                >
                  <div className="h-12 w-12 animate-spin rounded-full border-4 border-muted border-t-primary" />
                  <p className="text-sm text-muted-foreground">Running inference…</p>
                </motion.div>
              )}

              {probs && !inferring && topLabel && topMeta && (
                <motion.div
                  key="results"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex flex-col gap-4"
                >
                  {/* Top prediction card */}
                  <div
                    className="flex items-center gap-4 rounded-2xl border p-5"
                    style={{ background: topMeta.bg, borderColor: topMeta.border }}
                  >
                    <div
                      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl text-3xl border"
                      style={{ borderColor: topMeta.border }}
                    >
                      {topMeta.emoji}
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Detected Material</p>
                      <p className="mt-0.5 text-2xl font-extrabold tracking-tight" style={{ color: topMeta.color }}>
                        {topLabel}
                      </p>
                      <p className="text-sm font-semibold opacity-70" style={{ color: topMeta.color }}>
                        {(probs[topIdx] * 100).toFixed(1)}% confidence
                      </p>
                    </div>
                  </div>

                  {/* Probability bars */}
                  <div className="rounded-2xl border border-border bg-card p-5">
                    <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground">All Classes</p>
                    <div className="flex flex-col gap-3">
                      {LABELS.map((label, i) => (
                        <ProbBar
                          key={label}
                          label={label}
                          prob={probs[i]}
                          isTop={label === topLabel}
                          delay={i * 0.07}
                        />
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Material legend */}
            <div className="grid grid-cols-4 gap-2">
              {LABELS.map((label) => {
                const meta = MATERIAL_META[label];
                return (
                  <div
                    key={label}
                    className="flex flex-col items-center gap-1 rounded-xl border border-border bg-muted/30 py-3 text-center text-xs"
                  >
                    <span className="text-xl">{meta.emoji}</span>
                    <span className="font-semibold" style={{ color: meta.color }}>{label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Hero ────────────────────────────────────────────────────────────────────

function HeroSection() {
  return (
    <section className="relative overflow-hidden">
      <div className="py-24 md:pb-32 lg:pb-36 lg:pt-72">
        {/* Text */}
        <div className="relative z-10 mx-auto flex max-w-7xl flex-col px-6 lg:block lg:px-12">
          <div className="mx-auto max-w-lg text-center lg:ml-0 lg:max-w-full lg:text-left">
            <h1 className="mt-8 max-w-2xl text-balance text-5xl font-extrabold tracking-tight md:text-6xl lg:mt-16 xl:text-7xl">
              Identify Materials<br />Instantly with AI
            </h1>
            <p className="mt-6 max-w-xl text-balance text-lg text-muted-foreground">
              Upload any photo and classify it as Metal, Glass, Paper, or Plastic.
              A MobileNetV2 model runs directly in the browser — no data leaves the device.
            </p>
            <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row lg:justify-start">
              <Button asChild size="lg" className="h-12 rounded-full pl-5 pr-4 text-base font-bold">
                <a href="#classifier">
                  Classify Now
                  <Zap className="ml-2 h-4 w-4" />
                </a>
              </Button>
              <Button
                asChild
                size="lg"
                variant="ghost"
                className="h-12 rounded-full px-5 text-base hover:bg-zinc-950/5 dark:hover:bg-white/5"
              >
                <a href="https://github.com/davidhoang1552-max/material-classifier-ai" target="_blank" rel="noopener noreferrer">
                  View on GitHub
                </a>
              </Button>
            </div>
          </div>
        </div>

        {/* Background gradient overlay */}
        <div className="aspect-[2/3] absolute inset-1 overflow-hidden rounded-3xl border border-black/10 sm:aspect-video lg:rounded-[3rem] dark:border-white/5">
          <div className="size-full bg-gradient-to-br from-indigo-950 via-slate-900 to-cyan-950 opacity-70" />
          {/* Animated blobs */}
          <div className="absolute inset-0 overflow-hidden">
            <motion.div
              className="absolute -top-32 -left-32 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl"
              animate={{ x: [0, 40, 0], y: [0, 30, 0] }}
              transition={{ repeat: Infinity, duration: 12, ease: 'easeInOut' }}
            />
            <motion.div
              className="absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-cyan-500/20 blur-3xl"
              animate={{ x: [0, -40, 0], y: [0, -30, 0] }}
              transition={{ repeat: Infinity, duration: 10, ease: 'easeInOut', delay: 2 }}
            />
            <motion.div
              className="absolute top-1/2 left-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet-500/10 blur-3xl"
              animate={{ scale: [1, 1.3, 1] }}
              transition={{ repeat: Infinity, duration: 8, ease: 'easeInOut', delay: 1 }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Slider section ───────────────────────────────────────────────────────────

function SliderSection() {
  return (
    <section className="bg-background pb-2">
      <div className="group relative m-auto max-w-7xl px-6">
        <div className="flex flex-col items-center md:flex-row">
          <div className="md:max-w-44 md:border-r md:pr-6">
            <p className="text-end text-sm text-muted-foreground">Detects 4 materials</p>
          </div>
          <div className="relative py-6 md:w-[calc(100%-11rem)]">
            <InfiniteSlider speedOnHover={20} speed={40} gap={80}>
              {MATERIAL_FACTS.map((fact) => (
                <div key={fact.label} className="flex items-center gap-2 text-muted-foreground">
                  <span className="text-2xl">{fact.icon}</span>
                  <span className="text-sm font-medium">{fact.label}</span>
                </div>
              ))}
            </InfiniteSlider>
            <div className="from-background pointer-events-none absolute inset-y-0 left-0 w-20 bg-gradient-to-r" />
            <div className="from-background pointer-events-none absolute inset-y-0 right-0 w-20 bg-gradient-to-l" />
            <ProgressiveBlur
              className="pointer-events-none absolute left-0 top-0 h-full w-20"
              direction="left"
              blurIntensity={1}
            />
            <ProgressiveBlur
              className="pointer-events-none absolute right-0 top-0 h-full w-20"
              direction="right"
              blurIntensity={1}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── About section ────────────────────────────────────────────────────────────

function AboutSection() {
  const stats = [
    { value: '224×224', label: 'Input Resolution' },
    { value: '538K',    label: 'Parameters'       },
    { value: '4',       label: 'Output Classes'   },
    { value: '100%',    label: 'Client-Side'      },
  ];

  return (
    <section id="about" className="bg-muted/30 py-24">
      <div className="mx-auto max-w-7xl px-6 lg:px-12">
        <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Architecture</p>
            <h2 className="text-3xl font-bold tracking-tight md:text-4xl">MobileNetV2 Backbone</h2>
            <p className="mt-4 text-muted-foreground leading-relaxed">
              Built on a MobileNetV2 backbone fine-tuned for material classification.
              The model was trained using Google Teachable Machine and converted to TensorFlow.js format,
              enabling full client-side inference with no backend required.
            </p>
            <p className="mt-4 text-muted-foreground leading-relaxed">
              All 538,708 parameters load directly into the browser via WebGL acceleration,
              meaning classification results appear in under a second on most devices.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {stats.map((s) => (
              <div key={s.label} className="rounded-2xl border border-border bg-background p-6">
                <p className="text-3xl font-extrabold tracking-tight">{s.value}</p>
                <p className="mt-1 text-sm text-muted-foreground">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Footer ───────────────────────────────────────────────────────────────────

function Footer() {
  return (
    <footer className="border-t border-border py-8">
      <div className="mx-auto max-w-7xl px-6 text-center text-xs text-muted-foreground lg:px-12">
        <p>
          Inference runs entirely in the browser via TensorFlow.js. No images are uploaded to any server.
        </p>
        <p className="mt-1">
          <a
            href="https://github.com/davidhoang1552-max/material-classifier-ai"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-foreground underline underline-offset-2 transition-colors"
          >
            View source on GitHub
          </a>
        </p>
      </div>
    </footer>
  );
}

// ─── Page export ──────────────────────────────────────────────────────────────

export default function MaterialClassifierApp() {
  return (
    <>
      <HeroHeader />
      <main className="overflow-x-hidden">
        <HeroSection />
        <SliderSection />
        <ClassifierSection />
        <AboutSection />
      </main>
      <Footer />
    </>
  );
}

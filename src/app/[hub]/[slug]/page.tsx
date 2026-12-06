import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { HUB_META, isValidHub } from '@/data/hubs';
import { getToolBySlug } from '@/data/toolsRegistry';

// Data tools
import { JsonFormatter } from '@/components/tools/JsonFormatter';
import { CsvCleaner } from '@/components/tools/CsvCleaner';
import { CsvJsonConverter } from '@/components/tools/CsvJsonConverter';
import { MockGenerator } from '@/components/tools/MockGenerator';
import { JsonTransformTools } from '@/components/tools/data/JsonTransformTools';
import { JsonViewerAndPath } from '@/components/tools/data/JsonViewerAndPath';
import { JsonDiffTool } from '@/components/tools/data/JsonDiffTool';
import { YamlJsonTool } from '@/components/tools/data/YamlJsonTool';
import { CsvColumnOps } from '@/components/tools/data/CsvColumnOps';
import { CsvDelimiterTool } from '@/components/tools/data/CsvDelimiterTool';
import { SqlInsertTool } from '@/components/tools/data/SqlInsertTool';
import { CsvAnalyzerAndCharts } from '@/components/tools/data/CsvAnalyzerAndCharts';
import { StatisticsTool } from '@/components/tools/data/StatisticsTool';

// Utilities tools
import { ScientificCalculator } from '@/components/tools/utilities/ScientificCalculator';
import { UnitConverter } from '@/components/tools/utilities/UnitConverter';
import { CompoundInterest } from '@/components/tools/utilities/CompoundInterest';
import { TimestampConverter } from '@/components/tools/utilities/TimestampConverter';
import { FinanceCalculators } from '@/components/tools/utilities/FinanceCalculators';
import { MathCalculators } from '@/components/tools/utilities/MathCalculators';
import { DateTimeTools } from '@/components/tools/utilities/DateTimeTools';
import { QrCodeTools } from '@/components/tools/utilities/QrCodeTools';
import { BarcodeTools } from '@/components/tools/utilities/BarcodeTools';
import { TimersTools } from '@/components/tools/utilities/TimersTools';
import { RandomTools } from '@/components/tools/utilities/RandomTools';
import { NumberFormatTools } from '@/components/tools/utilities/NumberFormatTools';
import { HealthEverydayTools } from '@/components/tools/utilities/HealthEverydayTools';
import { DesignCssTools } from '@/components/tools/utilities/DesignCssTools';
import { AudioTools } from '@/components/tools/utilities/AudioTools';

// Security tools
import { PasswordSecretTools } from '@/components/tools/security/PasswordSecretTools';
import { CryptoEncryptTools } from '@/components/tools/security/CryptoEncryptTools';
import { HashAndFileInspector } from '@/components/tools/security/HashAndFileInspector';
import { JwtAndTotpTools } from '@/components/tools/security/JwtAndTotpTools';
import { KeyPairTools } from '@/components/tools/security/KeyPairTools';
import { PrivacyMediaTools } from '@/components/tools/security/PrivacyMediaTools';

// Text tools
import { CaseConverterTools } from '@/components/tools/text/CaseConverterTools';
import { TextStatsTools } from '@/components/tools/text/TextStatsTools';
import { TextLineAndCleanTools } from '@/components/tools/text/TextLineAndCleanTools';
import { TextDiffTools } from '@/components/tools/text/TextDiffTools';
import { MarkdownAndPrintTools } from '@/components/tools/text/MarkdownAndPrintTools';
import { UnicodeFancyTools } from '@/components/tools/text/UnicodeFancyTools';

// Developer tools
import { EncodingTools } from '@/components/tools/developer/EncodingTools';
import { RegexTools } from '@/components/tools/developer/RegexTools';
import { CodeFormatters } from '@/components/tools/developer/CodeFormatters';
import { GitAndSemverTools } from '@/components/tools/developer/GitAndSemverTools';
import { NetworkAndUrlTools } from '@/components/tools/developer/NetworkAndUrlTools';
import { ReferenceAndBrowserTools } from '@/components/tools/developer/ReferenceAndBrowserTools';
import { PlaygroundTools } from '@/components/tools/developer/PlaygroundTools';
import { DevVisualTools } from '@/components/tools/developer/DevVisualTools';

interface DynamicToolPageProps {
  params: Promise<{ hub: string; slug: string }>;
}

export async function generateMetadata({
  params,
}: DynamicToolPageProps): Promise<Metadata> {
  const { hub, slug } = await params;
  if (!isValidHub(hub)) {
    return { title: 'ไม่พบเครื่องมือ — Tino Kit' };
  }
  const resolvedSlug =
    hub === 'data' && slug === 'mock-generator' ? 'mock-data-generator' : slug;
  const tool = getToolBySlug(resolvedSlug, hub);
  const hubMeta = HUB_META[hub];

  if (!tool) {
    return {
      title: `ไม่พบเครื่องมือ — ${hubMeta.nameTh}`,
    };
  }

  const toolTitle = tool.name.includes(tool.englishName)
    ? tool.name
    : `${tool.name} (${tool.englishName})`;

  return {
    title: `${toolTitle} — Tino Kit`,
    description: tool.description,
  };
}

export default async function DynamicToolPage({
  params,
}: DynamicToolPageProps) {
  const { hub, slug } = await params;

  if (!isValidHub(hub)) {
    notFound();
  }

  if (hub === 'data' && slug === 'mock-generator') {
    redirect('/data/mock-data-generator');
  }

  const tool = getToolBySlug(slug, hub);
  if (!tool) {
    notFound();
  }

  switch (tool.slug) {
    /* ===================== DATA TOOLS (38) ===================== */
    case 'json-formatter':
    case 'json-validator':
    case 'json-studio':
      return <JsonFormatter tool={tool} initialMode="beautify2" />;
    case 'json-minifier':
      return <JsonFormatter tool={tool} initialMode="minify" />;
    case 'json-to-typescript':
      return <JsonFormatter tool={tool} initialMode="typescript" />;
    case 'json-sort-keys':
      return <JsonTransformTools tool={tool} mode="sort-keys" />;
    case 'json-flatten':
      return <JsonTransformTools tool={tool} mode="flatten" />;
    case 'json-unflatten':
      return <JsonTransformTools tool={tool} mode="unflatten" />;
    case 'json-escape':
      return <JsonTransformTools tool={tool} mode="escape" />;
    case 'json-unescape':
      return <JsonTransformTools tool={tool} mode="unescape" />;
    case 'json-schema':
      return <JsonTransformTools tool={tool} mode="schema" />;
    case 'json-viewer':
      return <JsonViewerAndPath tool={tool} mode="viewer" />;
    case 'json-path':
      return <JsonViewerAndPath tool={tool} mode="path" />;
    case 'json-diff':
      return <JsonDiffTool tool={tool} />;
    case 'yaml-json':
      return <YamlJsonTool tool={tool} />;
    case 'csv-studio':
    case 'csv-cleaner':
    case 'csv-duplicates':
    case 'csv-missing':
    case 'csv-formatter':
      return <CsvCleaner tool={tool} />;
    case 'csv-analyzer':
      return <CsvAnalyzerAndCharts tool={tool} mode="analyzer" />;
    case 'csv-chart':
      return <CsvAnalyzerAndCharts tool={tool} mode="chart" />;
    case 'csv-split-column':
      return <CsvColumnOps tool={tool} mode="split" />;
    case 'csv-merge-columns':
      return <CsvColumnOps tool={tool} mode="merge" />;
    case 'csv-sort-filter':
      return <CsvColumnOps tool={tool} mode="sort-filter" />;
    case 'csv-validator':
      return <CsvColumnOps tool={tool} mode="validate" />;
    case 'tsv-to-csv':
      return <CsvDelimiterTool tool={tool} initialFrom={'\t'} initialTo="," />;
    case 'csv-to-tsv':
      return <CsvDelimiterTool tool={tool} initialFrom="," initialTo={'\t'} />;
    case 'csv-delimiter-converter':
      return <CsvDelimiterTool tool={tool} initialFrom="," initialTo=";" />;
    case 'csv-to-json':
      return <CsvJsonConverter tool={tool} initialDirection="csv-to-json" />;
    case 'json-to-csv':
      return <CsvJsonConverter tool={tool} initialDirection="json-to-csv" />;
    case 'csv-to-sql':
      return <SqlInsertTool tool={tool} sourceType="csv" />;
    case 'json-to-sql':
    case 'sql-insert-generator':
      return <SqlInsertTool tool={tool} sourceType="json" />;
    case 'statistics-calculator':
      return <StatisticsTool tool={tool} mode="full" />;
    case 'standard-deviation':
      return <StatisticsTool tool={tool} mode="stddev" />;
    case 'percentile-calculator':
      return <StatisticsTool tool={tool} mode="percentile" />;
    case 'mock-data-generator':
    case 'mock-json':
      return <MockGenerator tool={tool} initialFormat="json" />;
    case 'mock-csv':
      return <MockGenerator tool={tool} initialFormat="csv" />;

    /* ===================== UTILITIES TOOLS (91) ===================== */
    case 'unit-converter':
    case 'length-converter':
      return <UnitConverter tool={tool} initialGroup="length" />;
    case 'weight-converter':
      return <UnitConverter tool={tool} initialGroup="weight" />;
    case 'temperature-converter':
      return <UnitConverter tool={tool} initialGroup="temperature" />;
    case 'speed-converter':
      return <UnitConverter tool={tool} initialGroup="speed" />;
    case 'area-converter':
      return <UnitConverter tool={tool} initialGroup="area" />;
    case 'volume-converter':
      return <UnitConverter tool={tool} initialGroup="volume" />;
    case 'bytes-converter':
      return <UnitConverter tool={tool} initialGroup="data" />;
    case 'scientific-calculator-pro':
    case 'scientific-calculator':
      return <ScientificCalculator tool={tool} />;
    case 'compound-interest':
      return <CompoundInterest tool={tool} />;
    case 'loan-calculator':
      return <FinanceCalculators tool={tool} mode="loan" />;
    case 'emi-calculator':
      return <FinanceCalculators tool={tool} mode="emi" />;
    case 'mortgage-calculator':
      return <FinanceCalculators tool={tool} mode="mortgage" />;
    case 'simple-interest':
      return <FinanceCalculators tool={tool} mode="simple-interest" />;
    case 'cagr-calculator':
      return <FinanceCalculators tool={tool} mode="cagr" />;
    case 'sip-calculator':
      return <FinanceCalculators tool={tool} mode="sip" />;
    case 'inflation-calculator':
      return <FinanceCalculators tool={tool} mode="inflation" />;
    case 'savings-goal':
      return <FinanceCalculators tool={tool} mode="savings-goal" />;
    case 'rule-of-72':
      return <FinanceCalculators tool={tool} mode="rule-of-72" />;
    case 'discount-calculator':
      return <FinanceCalculators tool={tool} mode="discount" />;
    case 'vat-calculator':
      return <FinanceCalculators tool={tool} mode="vat" />;
    case 'unit-price':
      return <FinanceCalculators tool={tool} mode="unit-price" />;
    case 'tip-calculator':
      return <FinanceCalculators tool={tool} mode="tip" />;
    case 'split-bill':
      return <FinanceCalculators tool={tool} mode="split-bill" />;
    case 'salary-calculator':
      return <FinanceCalculators tool={tool} mode="salary" />;
    case 'roi-calculator':
      return <FinanceCalculators tool={tool} mode="roi" />;
    case 'freelance-rate-calculator':
      return <FinanceCalculators tool={tool} mode="freelance-rate" />;
    case 'percentage-calculator':
      return <MathCalculators tool={tool} mode="percentage" />;
    case 'percentage-change':
      return <MathCalculators tool={tool} mode="percentage-change" />;
    case 'ratio-calculator':
      return <MathCalculators tool={tool} mode="ratio" />;
    case 'proportion-calculator':
      return <MathCalculators tool={tool} mode="proportion" />;
    case 'average-calculator':
      return <MathCalculators tool={tool} mode="average" />;
    case 'weighted-average':
      return <MathCalculators tool={tool} mode="weighted-average" />;
    case 'prime-checker':
      return <MathCalculators tool={tool} mode="prime" />;
    case 'gcd-lcm':
      return <MathCalculators tool={tool} mode="gcd-lcm" />;
    case 'factorial-calculator':
      return <MathCalculators tool={tool} mode="factorial" />;
    case 'exponent-calculator':
      return <MathCalculators tool={tool} mode="exponent" />;
    case 'logarithm-calculator':
      return <MathCalculators tool={tool} mode="logarithm" />;
    case 'modulo-calculator':
      return <MathCalculators tool={tool} mode="modulo" />;
    case 'quadratic-solver':
      return <MathCalculators tool={tool} mode="quadratic" />;
    case 'fraction-calculator':
      return <MathCalculators tool={tool} mode="fraction" />;
    case 'timestamp-converter':
    case 'unix-timestamp':
      return <TimestampConverter tool={tool} />;
    case 'timezone-converter':
      return <DateTimeTools tool={tool} mode="timezone" />;
    case 'world-clock':
      return <DateTimeTools tool={tool} mode="world-clock" />;
    case 'date-difference':
      return <DateTimeTools tool={tool} mode="date-diff" />;
    case 'working-days':
      return <DateTimeTools tool={tool} mode="working-days" />;
    case 'add-days':
      return <DateTimeTools tool={tool} mode="add-days" />;
    case 'time-calculator':
      return <DateTimeTools tool={tool} mode="time-calc" />;
    case 'duration-calculator':
      return <DateTimeTools tool={tool} mode="duration" />;
    case 'week-number':
      return <DateTimeTools tool={tool} mode="week-number" />;
    case 'iso-8601-formatter':
      return <DateTimeTools tool={tool} mode="iso-8601" />;
    case 'relative-time':
      return <DateTimeTools tool={tool} mode="relative-time" />;
    case 'countdown-timer':
      return <DateTimeTools tool={tool} mode="countdown" />;
    case 'age-calculator':
      return <DateTimeTools tool={tool} mode="age" />;
    case 'qr-generator':
      return <QrCodeTools tool={tool} mode="general" />;
    case 'wifi-qr':
      return <QrCodeTools tool={tool} mode="wifi" />;
    case 'vcard-qr':
      return <QrCodeTools tool={tool} mode="vcard" />;
    case 'qr-scanner':
      return <QrCodeTools tool={tool} mode="scanner" />;
    case 'barcode-generator':
      return <BarcodeTools tool={tool} initialFormat="CODE128" />;
    case 'ean-barcode':
      return <BarcodeTools tool={tool} initialFormat="EAN13" />;
    case 'upc-barcode':
      return <BarcodeTools tool={tool} initialFormat="UPCA" />;
    case 'stopwatch':
      return <TimersTools tool={tool} mode="stopwatch" />;
    case 'timer':
      return <TimersTools tool={tool} mode="timer" />;
    case 'pomodoro-timer':
      return <TimersTools tool={tool} mode="pomodoro" />;
    case 'random-number':
      return <RandomTools tool={tool} mode="number" />;
    case 'random-color':
      return <RandomTools tool={tool} mode="color" />;
    case 'random-name':
      return <RandomTools tool={tool} mode="name" />;
    case 'random-picker':
      return <RandomTools tool={tool} mode="picker" />;
    case 'dice-roller':
      return <RandomTools tool={tool} mode="dice" />;
    case 'number-base-converter':
      return <NumberFormatTools tool={tool} mode="base" />;
    case 'roman-numerals':
      return <NumberFormatTools tool={tool} mode="roman" />;
    case 'number-to-words':
      return <NumberFormatTools tool={tool} mode="words" />;
    case 'amount-in-words':
      return <NumberFormatTools tool={tool} mode="amount" />;
    case 'bmi-calculator':
      return <HealthEverydayTools tool={tool} mode="bmi" />;
    case 'calorie-calculator':
      return <HealthEverydayTools tool={tool} mode="calorie" />;
    case 'fuel-cost-calculator':
      return <HealthEverydayTools tool={tool} mode="fuel" />;
    case 'electricity-cost-calculator':
      return <HealthEverydayTools tool={tool} mode="electricity" />;
    case 'pace-calculator':
      return <HealthEverydayTools tool={tool} mode="pace" />;
    case 'aspect-ratio':
      return <DesignCssTools tool={tool} mode="aspect-ratio" />;
    case 'dpi-calculator':
      return <DesignCssTools tool={tool} mode="dpi" />;
    case 'resolution-calculator':
      return <DesignCssTools tool={tool} mode="resolution" />;
    case 'px-to-rem':
      return <DesignCssTools tool={tool} mode="px-rem" />;
    case 'viewport-calculator':
      return <DesignCssTools tool={tool} mode="viewport" />;
    case 'grid-calculator':
      return <DesignCssTools tool={tool} mode="grid" />;
    case 'golden-ratio':
      return <DesignCssTools tool={tool} mode="golden" />;
    case 'tone-generator':
      return <AudioTools tool={tool} mode="tone" />;
    case 'noise-generator':
      return <AudioTools tool={tool} mode="noise" />;
    case 'metronome':
      return <AudioTools tool={tool} mode="metronome" />;

    /* ===================== SECURITY TOOLS (36) ===================== */
    case 'password-generator':
      return <PasswordSecretTools tool={tool} mode="password" />;
    case 'passphrase-generator':
      return <PasswordSecretTools tool={tool} mode="passphrase" />;
    case 'random-string':
      return <PasswordSecretTools tool={tool} mode="random-string" />;
    case 'secret-generator':
      return <PasswordSecretTools tool={tool} mode="secret" />;
    case 'random-hex':
      return <PasswordSecretTools tool={tool} mode="hex" />;
    case 'random-base64':
      return <PasswordSecretTools tool={tool} mode="base64" />;
    case 'pin-generator':
      return <PasswordSecretTools tool={tool} mode="pin" />;
    case 'uuid-generator':
      return <PasswordSecretTools tool={tool} mode="uuid" />;
    case 'nanoid-generator':
      return <PasswordSecretTools tool={tool} mode="nanoid" />;
    case 'encrypt-text':
      return <CryptoEncryptTools tool={tool} mode="encrypt-text" />;
    case 'decrypt-text':
      return <CryptoEncryptTools tool={tool} mode="decrypt-text" />;
    case 'encrypt-file':
      return <CryptoEncryptTools tool={tool} mode="encrypt-file" />;
    case 'decrypt-file':
      return <CryptoEncryptTools tool={tool} mode="decrypt-file" />;
    case 'hash-generator':
      return <HashAndFileInspector tool={tool} mode="text-hash" />;
    case 'file-hash':
      return <HashAndFileInspector tool={tool} mode="file-hash" />;
    case 'file-inspector':
      return <HashAndFileInspector tool={tool} mode="file-inspector" />;
    case 'hex-viewer':
      return <HashAndFileInspector tool={tool} mode="hex-viewer" />;
    case 'jwt-decoder':
    case 'jwt-inspect':
      return <JwtAndTotpTools tool={tool} mode="jwt-decode" />;
    case 'jwt-generator':
      return <JwtAndTotpTools tool={tool} mode="jwt-sign" />;
    case 'totp-generator':
      return <JwtAndTotpTools tool={tool} mode="totp" />;
    case 'key-pair-generator':
      return <KeyPairTools tool={tool} defaultAlgo="ECDSA-P256" />;
    case 'ssh-key-generator':
    case 'rsa-key-generator':
      return <KeyPairTools tool={tool} defaultAlgo="RSA-2048" />;
    case 'text-redactor':
      return <PrivacyMediaTools tool={tool} mode="text-redactor" />;
    case 'url-cleaner':
    case 'utm-cleaner':
      return <PrivacyMediaTools tool={tool} mode="url-cleaner" />;
    case 'exif-viewer':
    case 'image-metadata':
      return <PrivacyMediaTools tool={tool} mode="exif-viewer" />;
    case 'exif-remover':
    case 'remove-metadata':
      return <PrivacyMediaTools tool={tool} mode="exif-remover" />;
    case 'image-redact':
      return <PrivacyMediaTools tool={tool} mode="image-redact" />;
    case 'pdf-remove-metadata':
    case 'pdf-redact':
    case 'pdf-unlock':
    case 'pdf-protect':
    case 'pdf-change-password':
    case 'pdf-restrict':
      return <PrivacyMediaTools tool={tool} mode="pdf-privacy" />;

    /* ===================== TEXT TOOLS (69) ===================== */
    case 'markdown-editor':
    case 'markdown-preview':
      return <MarkdownAndPrintTools tool={tool} mode="md-editor" />;
    case 'markdown-to-html':
      return <MarkdownAndPrintTools tool={tool} mode="md-to-html" />;
    case 'html-to-markdown':
      return <MarkdownAndPrintTools tool={tool} mode="html-to-md" />;
    case 'markdown-toc':
      return <MarkdownAndPrintTools tool={tool} mode="md-toc" />;
    case 'markdown-link-extractor':
      return <MarkdownAndPrintTools tool={tool} mode="md-links" />;
    case 'markdown-formatter':
      return <MarkdownAndPrintTools tool={tool} mode="md-format" />;
    case 'latex-editor':
      return <MarkdownAndPrintTools tool={tool} mode="latex" />;
    case 'text-to-pdf':
    case 'markdown-to-pdf':
    case 'html-to-pdf':
      return <MarkdownAndPrintTools tool={tool} mode="to-pdf" />;
    case 'pdf-to-text':
      return <MarkdownAndPrintTools tool={tool} mode="pdf-to-text" />;
    case 'text-analyzer':
    case 'word-counter':
    case 'character-counter':
    case 'reading-time':
    case 'sentence-counter':
    case 'paragraph-counter':
    case 'line-counter':
      return <TextStatsTools tool={tool} mode="analyze" />;
    case 'duplicate-word-finder':
      return <TextStatsTools tool={tool} mode="duplicates" />;
    case 'repeated-phrase-finder':
      return <TextStatsTools tool={tool} mode="phrases" />;
    case 'text-cleaner':
      return <TextLineAndCleanTools tool={tool} mode="cleaner" />;
    case 'remove-duplicate-lines':
      return <TextLineAndCleanTools tool={tool} mode="dedupe" />;
    case 'sort-lines':
      return <TextLineAndCleanTools tool={tool} mode="sort" />;
    case 'reverse-lines':
      return <TextLineAndCleanTools tool={tool} mode="reverse" />;
    case 'remove-empty-lines':
      return <TextLineAndCleanTools tool={tool} mode="remove-empty" />;
    case 'shuffle-lines':
      return <TextLineAndCleanTools tool={tool} mode="shuffle" />;
    case 'trim-whitespace':
      return <TextLineAndCleanTools tool={tool} mode="trim" />;
    case 'remove-extra-spaces':
      return <TextLineAndCleanTools tool={tool} mode="extra-spaces" />;
    case 'strip-html-tags':
      return <TextLineAndCleanTools tool={tool} mode="strip-html" />;
    case 'smart-quotes':
      return <TextLineAndCleanTools tool={tool} mode="smart-quotes" />;
    case 'line-numbers':
      return <TextLineAndCleanTools tool={tool} mode="line-numbers" />;
    case 'whitespace-visualizer':
      return <TextLineAndCleanTools tool={tool} mode="whitespace" />;
    case 'find-replace':
      return <TextLineAndCleanTools tool={tool} mode="find-replace" />;
    case 'lorem-ipsum':
      return <TextLineAndCleanTools tool={tool} mode="lorem" />;
    case 'extract-urls':
      return <TextLineAndCleanTools tool={tool} mode="extract-urls" />;
    case 'extract-emails':
      return <TextLineAndCleanTools tool={tool} mode="extract-emails" />;
    case 'extract-hashtags':
      return <TextLineAndCleanTools tool={tool} mode="extract-hashtags" />;
    case 'extract-mentions':
      return <TextLineAndCleanTools tool={tool} mode="extract-mentions" />;
    case 'extract-numbers':
      return <TextLineAndCleanTools tool={tool} mode="extract-numbers" />;
    case 'extract-phone-numbers':
      return <TextLineAndCleanTools tool={tool} mode="extract-phones" />;
    case 'case-converter':
      return <CaseConverterTools tool={tool} initialMode="all" />;
    case 'camel-case':
      return <CaseConverterTools tool={tool} initialMode="camel" />;
    case 'pascal-case':
      return <CaseConverterTools tool={tool} initialMode="pascal" />;
    case 'snake-case':
      return <CaseConverterTools tool={tool} initialMode="snake" />;
    case 'kebab-case':
      return <CaseConverterTools tool={tool} initialMode="kebab" />;
    case 'slug-generator':
      return <CaseConverterTools tool={tool} initialMode="slug" />;
    case 'constant-case':
      return <CaseConverterTools tool={tool} initialMode="constant" />;
    case 'dot-case':
      return <CaseConverterTools tool={tool} initialMode="dot" />;
    case 'path-case':
      return <CaseConverterTools tool={tool} initialMode="path" />;
    case 'lowercase':
      return <CaseConverterTools tool={tool} initialMode="lower" />;
    case 'uppercase':
      return <CaseConverterTools tool={tool} initialMode="upper" />;
    case 'title-case':
      return <CaseConverterTools tool={tool} initialMode="title" />;
    case 'sentence-case':
      return <CaseConverterTools tool={tool} initialMode="sentence" />;
    case 'text-diff':
    case 'markdown-diff':
    case 'diff-checker':
      return <TextDiffTools tool={tool} />;
    case 'fancy-text-generator':
      return <UnicodeFancyTools tool={tool} mode="fancy" />;
    case 'bold-text-generator':
      return <UnicodeFancyTools tool={tool} mode="bold" />;
    case 'italic-text-generator':
      return <UnicodeFancyTools tool={tool} mode="italic" />;
    case 'cursive-text-generator':
      return <UnicodeFancyTools tool={tool} mode="cursive" />;
    case 'strikethrough-text':
      return <UnicodeFancyTools tool={tool} mode="strike" />;
    case 'upside-down-text':
      return <UnicodeFancyTools tool={tool} mode="upside-down" />;
    case 'small-caps-text':
      return <UnicodeFancyTools tool={tool} mode="small-caps" />;
    case 'bubble-text':
      return <UnicodeFancyTools tool={tool} mode="bubble" />;
    case 'fancy-to-plain-text':
      return <UnicodeFancyTools tool={tool} mode="plain" />;
    case 'unicode-inspector':
      return <UnicodeFancyTools tool={tool} mode="inspector" />;
    case 'image-to-ascii':
      return <UnicodeFancyTools tool={tool} mode="ascii-art" />;

    /* ===================== DEVELOPER TOOLS (134) ===================== */
    case 'regex-tester':
      return <RegexTools tool={tool} mode="tester" />;
    case 'regex-library':
      return <RegexTools tool={tool} mode="library" />;
    case 'regex-escape':
      return <RegexTools tool={tool} mode="escape" />;
    case 'regex-splitter':
      return <RegexTools tool={tool} mode="split" />;
    case 'regex-match-extractor':
      return <RegexTools tool={tool} mode="extract" />;

    case 'base64':
      return <EncodingTools tool={tool} kind="base64" />;
    case 'base64-decode':
      return <EncodingTools tool={tool} kind="base64" initialDecode />;
    case 'url-encoder':
      return <EncodingTools tool={tool} kind="url" />;
    case 'url-decoder':
      return <EncodingTools tool={tool} kind="url" initialDecode />;
    case 'html-entities':
      return <EncodingTools tool={tool} kind="html" />;
    case 'html-decode':
      return <EncodingTools tool={tool} kind="html" initialDecode />;
    case 'hex-encoder':
      return <EncodingTools tool={tool} kind="hex" />;
    case 'hex-decoder':
      return <EncodingTools tool={tool} kind="hex" initialDecode />;
    case 'binary-converter':
      return <EncodingTools tool={tool} kind="binary" />;
    case 'ascii-converter':
      return <EncodingTools tool={tool} kind="ascii" />;
    case 'octal-converter':
      return <EncodingTools tool={tool} kind="octal" />;
    case 'unicode-converter':
      return <EncodingTools tool={tool} kind="unicode-escape" />;
    case 'code-point-converter':
      return <EncodingTools tool={tool} kind="codepoint" />;
    case 'base32-encoder':
      return <EncodingTools tool={tool} kind="base32" />;
    case 'rot13':
      return <EncodingTools tool={tool} kind="rot13" />;
    case 'morse-code':
      return <EncodingTools tool={tool} kind="morse" />;

    case 'sql-formatter':
      return <CodeFormatters tool={tool} mode="sql-format" />;
    case 'sql-minifier':
      return <CodeFormatters tool={tool} mode="sql-minify" />;
    case 'sql-in-clause':
      return <CodeFormatters tool={tool} mode="sql-in" />;
    case 'yaml-formatter':
      return <CodeFormatters tool={tool} mode="yaml-format" />;
    case 'xml-formatter':
      return <CodeFormatters tool={tool} mode="xml-format" />;
    case 'xml-validator':
      return <CodeFormatters tool={tool} mode="xml-validate" />;
    case 'html-formatter':
      return <CodeFormatters tool={tool} mode="html-format" />;
    case 'html-minifier':
      return <CodeFormatters tool={tool} mode="html-minify" />;
    case 'css-formatter':
      return <CodeFormatters tool={tool} mode="css-format" />;
    case 'css-minifier':
      return <CodeFormatters tool={tool} mode="css-minify" />;

    case 'gitignore-generator':
      return <GitAndSemverTools tool={tool} mode="gitignore" />;
    case 'conventional-commit':
      return <GitAndSemverTools tool={tool} mode="commit" />;
    case 'git-branch-name':
      return <GitAndSemverTools tool={tool} mode="branch" />;
    case 'semver-calculator':
    case 'semver-parser':
      return <GitAndSemverTools tool={tool} mode="semver" />;
    case 'github-url-parser':
      return <GitAndSemverTools tool={tool} mode="github-url" />;
    case 'cron-helper':
      return <GitAndSemverTools tool={tool} mode="cron" />;

    case 'url-parser':
      return <NetworkAndUrlTools tool={tool} mode="url-parser" />;
    case 'query-string-builder':
      return <NetworkAndUrlTools tool={tool} mode="query-builder" />;
    case 'query-string-parser':
      return <NetworkAndUrlTools tool={tool} mode="query-parser" />;
    case 'utm-builder':
      return <NetworkAndUrlTools tool={tool} mode="utm-builder" />;
    case 'http-client':
      return <NetworkAndUrlTools tool={tool} mode="http-client" />;
    case 'curl-converter':
      return <NetworkAndUrlTools tool={tool} mode="curl-converter" />;
    case 'curl-generator':
      return <NetworkAndUrlTools tool={tool} mode="curl-gen" />;
    case 'fetch-generator':
      return <NetworkAndUrlTools tool={tool} mode="fetch-gen" />;
    case 'axios-generator':
      return <NetworkAndUrlTools tool={tool} mode="axios-gen" />;
    case 'httpie-generator':
      return <NetworkAndUrlTools tool={tool} mode="httpie-gen" />;
    case 'subnet-calculator':
      return <NetworkAndUrlTools tool={tool} mode="subnet" />;
    case 'cidr-splitter':
      return <NetworkAndUrlTools tool={tool} mode="cidr-split" />;
    case 'ip-range-to-cidr':
      return <NetworkAndUrlTools tool={tool} mode="ip-range" />;
    case 'ipv6-calculator':
      return <NetworkAndUrlTools tool={tool} mode="ipv6" />;
    case 'ip-converter':
      return <NetworkAndUrlTools tool={tool} mode="ip-converter" />;
    case 'chmod-calculator':
      return <NetworkAndUrlTools tool={tool} mode="chmod" />;

    case 'http-status':
      return <ReferenceAndBrowserTools tool={tool} mode="http-status" />;
    case 'mime-lookup':
      return <ReferenceAndBrowserTools tool={tool} mode="mime-lookup" />;
    case 'http-headers-reference':
      return <ReferenceAndBrowserTools tool={tool} mode="http-headers" />;
    case 'git-commands':
      return <ReferenceAndBrowserTools tool={tool} mode="git-commands" />;
    case 'ascii-table':
      return <ReferenceAndBrowserTools tool={tool} mode="ascii-table" />;
    case 'user-agent':
      return <ReferenceAndBrowserTools tool={tool} mode="user-agent" />;
    case 'browser-info':
      return <ReferenceAndBrowserTools tool={tool} mode="browser-info" />;
    case 'keyboard-tester':
      return <ReferenceAndBrowserTools tool={tool} mode="keyboard-tester" />;

    case 'html-playground':
      return <PlaygroundTools tool={tool} mode="html" />;
    case 'css-playground':
      return <PlaygroundTools tool={tool} mode="css" />;
    case 'javascript-playground':
      return <PlaygroundTools tool={tool} mode="js" />;

    case 'color-tools':
      return <DevVisualTools tool={tool} mode="color-picker" />;
    case 'contrast-checker':
      return <DevVisualTools tool={tool} mode="contrast-checker" />;
    case 'clamp-generator':
      return <DevVisualTools tool={tool} mode="clamp-generator" />;
    case 'code-to-image':
      return <DevVisualTools tool={tool} mode="code-to-image" />;
    case 'favicon-generator':
    case 'app-icon-generator':
      return <DevVisualTools tool={tool} mode="favicon" />;
    case 'sprite-sheet-generator':
      return <DevVisualTools tool={tool} mode="sprite-sheet" />;
    case 'placeholder-image':
      return <DevVisualTools tool={tool} mode="placeholder-image" />;
    case 'image-to-base64':
      return <DevVisualTools tool={tool} mode="image-to-base64" />;
    case 'og-image-maker':
      return <DevVisualTools tool={tool} mode="og-image" />;

    default:
      notFound();
  }
}

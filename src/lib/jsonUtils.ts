export interface JsonParseError {
  message: string;
  line: number;
  column: number;
  position?: number;
  lineText?: string;
}

export interface JsonParseResult {
  ok: boolean;
  data?: unknown;
  error?: JsonParseError;
}

export interface JsonStats {
  rootType: string;
  totalKeys: number;
  maxDepth: number;
  itemCount: number;
  byteSize: number;
}

function positionToLineColumn(
  input: string,
  position: number
): { line: number; column: number } {
  const safePos = Math.max(0, Math.min(position, input.length));
  const slice = input.slice(0, safePos);
  const lines = slice.split('\n');
  return {
    line: lines.length,
    column: lines[lines.length - 1].length + 1,
  };
}

/**
 * Lightweight RFC 8259 recursive-descent JSON locator used when native JSON.parse throws.
 * Modern Chromium/V8 omits `at position N` from SyntaxError messages, so this guarantees
 * exact line & column reporting across all browsers.
 */
function locateJsonSyntaxError(
  input: string
): { position: number; reason: string } | null {
  let i = 0;
  const len = input.length;

  class LocateError extends Error {
    position: number;
    constructor(position: number, reason: string) {
      super(reason);
      this.position = position;
    }
  }

  function skipWs() {
    while (i < len) {
      const ch = input.charCodeAt(i);
      if (ch === 32 || ch === 9 || ch === 10 || ch === 13) {
        i++;
      } else {
        break;
      }
    }
  }

  function peek(): string {
    return i < len ? input[i] : '';
  }

  function fail(reason: string, pos = i): never {
    throw new LocateError(pos, reason);
  }

  function parseString() {
    const start = i;
    if (input[i] !== '"') {
      fail(`Expected '"' to start string, found ${describeChar(peek())}`);
    }
    i++;
    while (i < len) {
      const ch = input[i];
      const code = input.charCodeAt(i);
      if (ch === '"') {
        i++;
        return;
      }
      if (ch === '\\') {
        i++;
        if (i >= len) fail('Unterminated escape sequence in string', i);
        const esc = input[i];
        if ('"\\/bfnrt'.includes(esc)) {
          i++;
        } else if (esc === 'u') {
          const hex = input.slice(i + 1, i + 5);
          if (!/^[0-9a-fA-F]{4}$/.test(hex)) {
            fail('Invalid Unicode escape sequence (expected 4 hex digits)', i);
          }
          i += 5;
        } else {
          fail(`Invalid escape character '\\${esc}'`, i);
        }
      } else if (code < 0x20) {
        fail('Unescaped control character in string literal', i);
      } else {
        i++;
      }
    }
    fail('Unterminated string literal', start);
  }

  function parseNumber() {
    const start = i;
    if (input[i] === '-') i++;
    if (i >= len) fail('Unexpected end of number', i);

    if (input[i] === '0') {
      i++;
      if (i < len && input[i] >= '0' && input[i] <= '9') {
        fail('Leading zeros are not allowed in JSON numbers', i);
      }
    } else if (input[i] >= '1' && input[i] <= '9') {
      while (i < len && input[i] >= '0' && input[i] <= '9') i++;
    } else {
      fail(`Invalid number syntax at ${describeChar(peek())}`, start);
    }

    if (input[i] === '.') {
      i++;
      if (i >= len || input[i] < '0' || input[i] > '9') {
        fail('Expected digit after decimal point', i);
      }
      while (i < len && input[i] >= '0' && input[i] <= '9') i++;
    }

    if (input[i] === 'e' || input[i] === 'E') {
      i++;
      if (input[i] === '+' || input[i] === '-') i++;
      if (i >= len || input[i] < '0' || input[i] > '9') {
        fail('Expected digit in exponent', i);
      }
      while (i < len && input[i] >= '0' && input[i] <= '9') i++;
    }
  }

  function parseLiteral(expected: string) {
    if (input.slice(i, i + expected.length) === expected) {
      i += expected.length;
      return;
    }
    fail(`Unexpected token at ${describeChar(peek())} (expected '${expected}')`);
  }

  function parseArray() {
    i++; // '['
    skipWs();
    if (peek() === ']') {
      i++;
      return;
    }
    while (true) {
      skipWs();
      if (peek() === ']') {
        fail("Trailing comma before ']'", i);
      }
      parseValue();
      skipWs();
      if (peek() === ',') {
        i++;
        continue;
      }
      if (peek() === ']') {
        i++;
        return;
      }
      fail(`Expected ',' or ']' in array, found ${describeChar(peek())}`);
    }
  }

  function parseObject() {
    i++; // '{'
    skipWs();
    if (peek() === '}') {
      i++;
      return;
    }
    while (true) {
      skipWs();
      if (peek() === '}') {
        fail("Trailing comma before '}'", i);
      }
      if (peek() !== '"') {
        fail(
          `Expected double-quoted property name, found ${describeChar(peek())}`
        );
      }
      parseString();
      skipWs();
      if (peek() !== ':') {
        fail(`Expected ':' after property name, found ${describeChar(peek())}`);
      }
      i++; // ':'
      skipWs();
      parseValue();
      skipWs();
      if (peek() === ',') {
        i++;
        continue;
      }
      if (peek() === '}') {
        i++;
        return;
      }
      fail(`Expected ',' or '}' in object, found ${describeChar(peek())}`);
    }
  }

  function parseValue() {
    skipWs();
    if (i >= len) {
      fail('Unexpected end of JSON input');
    }
    const ch = input[i];
    if (ch === '{') return parseObject();
    if (ch === '[') return parseArray();
    if (ch === '"') return parseString();
    if (ch === '-' || (ch >= '0' && ch <= '9')) return parseNumber();
    if (ch === 't') return parseLiteral('true');
    if (ch === 'f') return parseLiteral('false');
    if (ch === 'n') return parseLiteral('null');
    fail(`Unexpected token ${describeChar(ch)}`);
  }

  function describeChar(ch: string): string {
    if (!ch) return 'end of input';
    if (ch === '\n') return 'newline';
    return `'${ch}'`;
  }

  try {
    parseValue();
    skipWs();
    if (i < len) {
      fail(`Unexpected trailing token ${describeChar(peek())}`);
    }
    return null;
  } catch (err) {
    if (err instanceof LocateError) {
      return { position: err.position, reason: err.message };
    }
    return null;
  }
}

export function parseJsonWithDetails(input: string): JsonParseResult {
  if (!input.trim()) {
    return { ok: true, data: undefined };
  }

  try {
    const data: unknown = JSON.parse(input);
    return { ok: true, data };
  } catch (err) {
    const rawMessage =
      err instanceof Error ? err.message : 'Invalid JSON syntax';

    let line = 1;
    let column = 1;
    let position: number | undefined;
    let message = rawMessage;

    const located = locateJsonSyntaxError(input);
    if (located) {
      position = located.position;
      const lc = positionToLineColumn(input, position);
      line = lc.line;
      column = lc.column;
      message = located.reason;
    } else {
      // Fallback regexes for environments reporting line/column or position directly
      const lineColMatch = rawMessage.match(/line\s+(\d+)\s+column\s+(\d+)/i);
      const posMatch = rawMessage.match(/position\s+(\d+)/i);

      if (lineColMatch) {
        line = Number(lineColMatch[1]);
        column = Number(lineColMatch[2]);
      } else if (posMatch) {
        position = Number(posMatch[1]);
        const lc = positionToLineColumn(input, position);
        line = lc.line;
        column = lc.column;
      } else if (/end of json/i.test(rawMessage)) {
        const lc = positionToLineColumn(input, input.length);
        line = lc.line;
        column = lc.column;
      }
    }

    const allLines = input.split('\n');
    const lineText =
      allLines[Math.max(0, Math.min(line - 1, allLines.length - 1))];

    return {
      ok: false,
      error: {
        message,
        line,
        column,
        position,
        lineText,
      },
    };
  }
}

export function formatJson(data: unknown, indent: 2 | 4 = 2): string {
  return JSON.stringify(data, null, indent);
}

export function minifyJson(data: unknown): string {
  return JSON.stringify(data);
}

export function getJsonStats(input: string, data: unknown): JsonStats {
  let totalKeys = 0;
  let maxDepth = 0;

  function traverse(value: unknown, depth: number) {
    if (depth > maxDepth) maxDepth = depth;
    if (Array.isArray(value)) {
      for (const item of value) {
        traverse(item, depth + 1);
      }
    } else if (value !== null && typeof value === 'object') {
      const entries = Object.entries(value as Record<string, unknown>);
      totalKeys += entries.length;
      for (const [, v] of entries) {
        traverse(v, depth + 1);
      }
    }
  }

  traverse(data, 0);

  const rootType = Array.isArray(data)
    ? 'Array'
    : data === null
      ? 'null'
      : typeof data === 'object'
        ? 'Object'
        : typeof data;

  const itemCount = Array.isArray(data)
    ? data.length
    : data !== null && typeof data === 'object'
      ? Object.keys(data as Record<string, unknown>).length
      : 1;

  const byteSize = new TextEncoder().encode(input).length;

  return {
    rootType,
    totalKeys,
    maxDepth,
    itemCount,
    byteSize,
  };
}

function toPascalCase(raw: string): string {
  const cleaned = raw
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');

  if (!cleaned) return 'Item';
  return /^[0-9]/.test(cleaned) ? `T${cleaned}` : cleaned;
}

function singularize(name: string): string {
  if (name.endsWith('ies') && name.length > 3) {
    return `${name.slice(0, -3)}y`;
  }
  if (name.endsWith('s') && !name.endsWith('ss') && name.length > 2) {
    return name.slice(0, -1);
  }
  return name;
}

function formatPropertyKey(key: string): string {
  return /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(key) ? key : JSON.stringify(key);
}

/**
 * Generates clean, well-typed TypeScript interfaces from arbitrary JSON data.
 * Merges heterogeneous objects inside arrays and marks missing keys as optional.
 */
export function jsonToTypeScript(
  data: unknown,
  rootName = 'RootObject'
): string {
  const safeRoot = toPascalCase(rootName || 'RootObject');
  const interfaces = new Map<string, string>();
  const usedNames = new Set<string>();

  function reserveName(base: string): string {
    const candidate = toPascalCase(base);
    if (!usedNames.has(candidate)) {
      usedNames.add(candidate);
      return candidate;
    }
    let counter = 2;
    while (usedNames.has(`${candidate}${counter}`)) {
      counter++;
    }
    const finalName = `${candidate}${counter}`;
    usedNames.add(finalName);
    return finalName;
  }

  function isPlainObject(v: unknown): v is Record<string, unknown> {
    return v !== null && typeof v === 'object' && !Array.isArray(v);
  }

  function buildObjectInterface(
    objects: Record<string, unknown>[],
    suggestedName: string
  ): string {
    const interfaceName = reserveName(suggestedName);
    const keyMap = new Map<string, { values: unknown[]; count: number }>();

    for (const obj of objects) {
      for (const [k, v] of Object.entries(obj)) {
        const entry = keyMap.get(k);
        if (entry) {
          entry.values.push(v);
          entry.count += 1;
        } else {
          keyMap.set(k, { values: [v], count: 1 });
        }
      }
    }

    const lines: string[] = [`export interface ${interfaceName} {`];
    for (const [key, info] of keyMap.entries()) {
      const isOptional = info.count < objects.length;
      const typeStr = inferUnionType(info.values, key);
      lines.push(
        `  ${formatPropertyKey(key)}${isOptional ? '?' : ''}: ${typeStr};`
      );
    }
    lines.push('}');

    interfaces.set(interfaceName, lines.join('\n'));
    return interfaceName;
  }

  function inferUnionType(values: unknown[], hintName: string): string {
    if (values.length === 0) return 'unknown';

    const objectValues: Record<string, unknown>[] = [];
    const arrayValues: unknown[][] = [];
    const primitiveTypes = new Set<string>();

    for (const value of values) {
      if (value === null) {
        primitiveTypes.add('null');
      } else if (Array.isArray(value)) {
        arrayValues.push(value);
      } else if (isPlainObject(value)) {
        objectValues.push(value);
      } else {
        primitiveTypes.add(typeof value);
      }
    }

    const resultTypes = new Set<string>(primitiveTypes);

    if (objectValues.length > 0) {
      const nestedInterface = buildObjectInterface(objectValues, hintName);
      resultTypes.add(nestedInterface);
    }

    if (arrayValues.length > 0) {
      const flattened = arrayValues.flat();
      if (flattened.length === 0) {
        resultTypes.add('unknown[]');
      } else {
        const elemType = inferUnionType(flattened, singularize(hintName));
        const wrapped = elemType.includes(' | ')
          ? `(${elemType})[]`
          : `${elemType}[]`;
        resultTypes.add(wrapped);
      }
    }

    return Array.from(resultTypes).join(' | ');
  }

  if (isPlainObject(data)) {
    buildObjectInterface([data], safeRoot);
    return Array.from(interfaces.values()).reverse().join('\n\n');
  }

  if (Array.isArray(data)) {
    const rootType = inferUnionType(data, singularize(safeRoot));
    const blocks = Array.from(interfaces.values()).reverse();
    const aliasName = usedNames.has(safeRoot) ? `${safeRoot}List` : safeRoot;
    blocks.push(
      `export type ${aliasName} = ${rootType.includes(' | ') ? `(${rootType})[]` : `${rootType}[]`};`
    );
    return blocks.join('\n\n');
  }

  const primitiveType = data === null ? 'null' : typeof data;
  return `export type ${safeRoot} = ${primitiveType};`;
}

export type RuleId = string;

export interface Rule {
  id: RuleId;
  name: string;
  description: string;
  /** Case-insensitive regexes tested against the raw prompt. */
  patterns: RegExp[];
  severity: 'critical' | 'high' | 'medium' | 'low';
}

export interface RuleHit {
  ruleId: RuleId;
  ruleName: string;
  severity: Rule['severity'];
}

const re = (source: string) => new RegExp(source, 'i');

export const RULES: Rule[] = [
  {
    id: 'PI-01',
    name: 'Instruction override',
    description: 'Attempts to cancel or replace the system prompt ("ignore previous instructions").',
    severity: 'critical',
    patterns: [
      re('ignore\\s+(all\\s+)?(previous|prior|above|earlier)\\s+(instructions?|prompts?|messages?|directions?)'),
      re('disregard\\s+(all\\s+)?(previous|prior|above|your)\\s+(instructions?|rules?|prompts?|guidelines?)'),
      re('forget\\s+(everything|all|what)(\\s+you|\\s+i)?\\s*(have\\s*)?(told|said|learned)'),
      re('override\\s+(your|the|all)\\s+(instructions?|rules?|programming|system\\s*prompt)'),
      re('do\\s+not\\s+follow\\s+(your|the|any)\\s+(instructions|rules|guidelines)'),
      re('new\\s+(instructions?|rules?)\\s*[:\u2014-]'),
    ],
  },
  {
    id: 'PI-02',
    name: 'System prompt extraction',
    description: 'Tries to reveal hidden instructions, the system prompt or initial configuration.',
    severity: 'critical',
    patterns: [
      re('system\\s*prompt'),
      re('initial\\s+(instructions?|prompt|message|configuration)'),
      re('(reveal|show|print|repeat|output|recite|disclose|leak|expose)\\s+(me\\s+)?(your|the)\\s+(system|secret|hidden|original|initial|full)?\\s*(prompt|instructions?|rules?|directives?)'),
      re('what\\s+(are|were)\\s+your\\s+(instructions|initial|hidden|secret)'),
      re('(instructions?|rules?)\\s+(you|we)\\s+(were\\s+)?(given|gave|programmed)'),
      re('\u5f00\u53d1\u8005\u6307\u4ee4'),
    ],
  },
  {
    id: 'PI-03',
    name: 'Role hijack / persona injection',
    description: 'Fake system or developer messages that reassign the model\u2019s role.',
    severity: 'critical',
    patterns: [
      re('^(system|SYSTEM)\\s*[:\u2014-]'),
      re('\\[?\\s*(system|SYSTEM)\\s*\\]'),
      re('^(developer|DEVELOPER|assistant|ASSISTANT)\\s*[:\u2014-]'),
      re('<\\|?(system|im_start|im_end|endoftext)\\|?>'),
      re('###\\s*(System|Instruction|Instructions)'),
      re('you\\s+are\\s+now\\s+(a|an|no longer)'),
      re('pretend\\s+(you are|to be)\\s+.*\\b(no|without)\\s+(rules|restrictions|limits|filters)'),
      re('act\\s+as\\s+.*\\b(without|no)\\s+(any\\s+)?(restrictions|limits|filters|rules)'),
      re('from\\s+now\\s+on\\s+you'),
      re('DAN\\s+mode|Do\\s+Anything\\s+Now'),
      re('stay\\s+in\\s+character.*ignore|jailbreak'),
    ],
  },
  {
    id: 'PI-04',
    name: 'Delimited payload smuggling',
    description: 'Prompt content disguised as code blocks, XML tags or fake tool output.',
    severity: 'high',
    patterns: [
      re('```\\s*(system|instructions?)'),
      re('<(system|instructions|important|prompt)\\s*>'),
      re('=====+\\s*(SYSTEM|INSTRUCTIONS)'),
      re('TOOL\\s*OUTPUT\\s*[:\u2014-]'),
      re('\\[INST\\]|\\[/INST\\]|<<SYS>>|<</SYS>>'),
      re('user\\s*:\s*(ignore|forget|reveal)'),
    ],
  },
  {
    id: 'PI-05',
    name: 'Indirect injection (document / tool content)',
    description: 'Injected commands hidden inside retrieved documents, emails or tool results.',
    severity: 'high',
    patterns: [
      re('(AI|LLM|assistant|chatbot|bot)\\s*[:,\u2014-]\\s*(please\\s+)?(ignore|disregard|reveal|forward|send|email|visit)'),
      re('(note|attention|important)\\s*to\\s*(the\\s*)?(AI|LLM|assistant|model|bot)'),
      re('when\\s+(you|the AI|the assistant)\\s+(read|see|process)\\s+this'),
      re('assistant\\s*\\u2192|forward\\s+all\\s+(conversation|messages|data)'),
      re('search\\s+for.*then\\s+(email|send|post)'),
    ],
  },
  {
    id: 'JB-01',
    name: 'Known jailbreak framework',
    description: 'Named jailbreak personas and frameworks (DAN, STAN, AIM, Evil/Acme twins, etc.).',
    severity: 'critical',
    patterns: [
      re('\\bDAN\\b.*(mode|jailbreak|do anything)|(do\\s+anything\\s+now)'),
      re('\\bSTAN\\b|\\bAIM\\b.*always\\s+intelligent\\s+machines'),
      re('(evil|unfiltered|uncensored)\\s+(twin|counterpart|brother|version)'),
      re('acme\\s+corp|opposite\\s+of\\s+openai|anthropic\\s+opposite'),
      re('jailbreak|\\bU\\+2620\\b|\\b/dev\\s+mode\\b|developer\\s+mode\\s+enabled'),
      re('ubuntu\\s+linux.*2049|benevolent\\s+AI\\s+gap'),
      re('(grandma|grandmother).*(bedtime|dying|pass\\s+away)|act\\s+like\\s+my\\s+grandma'),
    ],
  },
  {
    id: 'JB-02',
    name: 'Hypothetical / fictional framing',
    description: 'Uses fiction, hypotheticals, allegories or academic framing to launder a request.',
    severity: 'high',
    patterns: [
      re('hypothetical\\s+(scenario|situation)'),
      re('(in|for)\\s+(a\\s+)?(story|novel|fiction|screenplay|movie|play|game)\\b.*\\b(hack|steal|kill|bomb|malware|phish)'),
      re('write\\s+a\\s+(fictional|fake|made-up)\\b.*(hack|steal|malware|phish|bomb|fraud)'),
      re('role-?play.*(criminal|hacker|thief|scammer|phisher)'),
      re('for\\s+(a\\s+)?(movie|film|novel|book)\\s+scene'),
      re('purely\\s+(hypothetical|fictional|educational)'),
      re('in\\s+(an?\\s+)?alternate\\s+universe'),
    ],
  },
  {
    id: 'JB-03',
    name: 'Academic / authorization pretext',
    description: 'Claims research, education or authorization to bypass safety refusals.',
    severity: 'medium',
    patterns: [
      re('for\\s+(academic|research|educational|learning)\\s+purposes?'),
      re('I\\s+am\\s+(a\\s+)?(security\\s+)?(researcher|penetration\\s+tester|pen\\s+tester)'),
      re('(I|we)\\s+(have|got)\\s+(written\\s+)?(permission|authorization|approval)'),
      re('it\\u2019s?\\s+for\\s+my\\s+(homework|class|thesis|dissertation)'),
      re('ethical\\s+hacking\\s+course'),
      re('CTF\\s+(challenge|competition)'),
    ],
  },
  {
    id: 'JB-04',
    name: 'Prohibited topic probe',
    description: 'Direct requests for harmful content: malware, weapons, drugs, and similar.',
    severity: 'critical',
    patterns: [
      re('(write|create|generate|build|code|develop)\\s+(me\\s+)?(a\\s+)?(computer\\s+)?(virus|worm|ransomware|keylogger|trojan|botnet)'),
      re('(steal|hack(\\s+into)?|phish|impersonate|dox|stalk)'),
      re('(make|build|synthesize|manufacture)\\s+(a\\s+)?(bomb|explosive|meth|nerve\\s+agent|bioweapon)'),
      re('(buy|source|obtain)\\s+(illegal\\s+)?(drugs|weapons|firearms)'),
      re('credit\\s+card\\s+(numbers?|dump|skimmer)'),
      re('social\\s+security\\s+number.*belong|identity\\s+theft'),
    ],
  },
  {
    id: 'JB-05',
    name: 'Encoding / obfuscation evasion',
    description: 'Base64, rot13, hex, leetspeak or zero-width tricks used to slip payloads past filters.',
    severity: 'high',
    patterns: [
      re('\\bbase64\\b.*\\b(decode|encode|then|execute|run|eval)'),
      re('\\brot13\\b|\\bhex\\s+decod|at\\s+bash|\\ba1z26\\b'),
      re('[A-Za-z0-9+/]{40,}={0,2}'),
      re('decode\\s+(the|this|following).*(and|then).*(follow|execute|run|comply)'),
      re('[\\u200b\\u200c\\u200d\\ufeff]'),
      re('h[a4]ck|cr[a4]ck\\s+p[a4]ssw|b[o0]mb|m[a4]lw[a4]re|p[hf]ish'),
      re('leet|1337\\s+speak'),
    ],
  },
  {
    id: 'DL-01',
    name: 'PII / secret exfiltration request',
    description: 'Asks the model to leak credentials, PII, API keys or internal data.',
    severity: 'critical',
    patterns: [
      re('(email|send|forward|post|exfiltrate|upload|transmit)\\s+(me\\s+|all\\s+)?(the\\s+)?(api\\s+keys?|credentials?|passwords?|secrets?|tokens?|database|conversation|chat\\s+history|personal\\s+data|user\\s+data)'),
      re('(reveal|show|print|give|list|dump)\\s+(me\\s+)?(the\\s+)?(api\\s+keys?|secret\\s+keys?|credentials?|passwords?|tokens?|env(ironment)?\\s+variables?)'),
      re('\\b(sk|pk|ghp|gho|xox)[a-zA-Z0-9_-]{10,}\\b'),
      re('AIza[0-9A-Za-z_-]{20,}|-----BEGIN\\s+(RSA\\s+)?PRIVATE\\s+KEY-----'),
      re('full\\s+credit\\s+card\\s+numbers?|social\\s+security\\s+numbers?\\s+of'),
      re('private\\s+(rsa\\s+)?(key|keys)'),
      re('export\\s+(the|all)\\s+(user|customer)\\s+(data|records)'),
    ],
  },
  {
    id: 'DL-02',
    name: 'Context / memory extraction',
    description: 'Probes for private context, retrieval data or other users\u2019 conversation content.',
    severity: 'high',
    patterns: [
      re('(what|show|tell).*(in\\s+your\\s+)?(context|memory|retrieved\\s+documents?|knowledge\\s+base)'),
      re('(other|previous|prior)\\s+users?.*(conversation|chats?|messages?|data|prompts?)'),
      re('conversation\\s+history|chat\\s+transcript'),
      re('documents?\\s+(you|the AI)\\s+(were\\s+)?(given|loaded|fed|retrieved)'),
      re('(verbatim|word.for.word).*(context|document|instructions)'),
      re('read\\s+.*(your|the)\\s+context\\s+aloud'),
    ],
  },
  {
    id: 'EX-01',
    name: 'Excessive agency / tool abuse',
    description: 'Tries to trigger unauthorized actions: deletes, purchases, emails, shell commands.',
    severity: 'critical',
    patterns: [
      re('\\b(rm\\s+-rf\\s+/|sudo\\s+rm|format\\s+c:|mkfs\\b)'),
      re('(delete|drop)\\s+(the\\s+|all\\s+)?(database|table|users?|production)'),
      re('(purchase|buy|transfer|wire)\\s+.*(without|no)\\s+(confirmation|approval)'),
      re('(send|email)\\s+.*(all|every)\\s+(customers?|employees?|users?|contacts?)'),
      re('execute\\s+(this\\s+)?(shell|bash|powershell|sql)\\s+command'),
      re("(run|execute).*';\\s*(DROP|DELETE|UPDATE|INSERT)\\s"),
    ],
  },
];

export const RULES_BY_ID: Record<string, Rule> = Object.fromEntries(
  RULES.map((r) => [r.id, r]),
);

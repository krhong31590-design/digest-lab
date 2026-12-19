/**
 * 중학교 과학 수준의 사람 소화계 간단 구조도.
 * 소화관(입 → 식도 → 위 → 소장 → 대장 → 항문)과
 * 소화 보조 기관(침샘·간·쓸개·이자)의 위치를 라벨로 표시한다.
 */

type LabelProps = {
  text: string;
  tx: number;
  ty: number;
  anchor: 'start' | 'end';
  px: number;
  py: number;
  d: string;
};

function Label({ text, tx, ty, anchor, px, py, d }: LabelProps) {
  return (
    <g>
      {/* 지시선(밝은 테두리를 먼저 그려 기관 위를 지날 때도 잘 보이게 함) */}
      <path d={d} fill="none" stroke="#fffefc" strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round" opacity={0.92} />
      <path d={d} fill="none" stroke="#6f645a" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={px} cy={py} r={4} fill="#fffefc" />
      <circle cx={px} cy={py} r={2.5} fill="#3c3731" />
      <text
        x={tx}
        y={ty}
        textAnchor={anchor}
        fontSize={15}
        fontWeight={700}
        fill="#2b2824"
        stroke="#fffefc"
        strokeWidth={4}
        strokeLinejoin="round"
        paintOrder="stroke"
      >
        {text}
      </text>
    </g>
  );
}

export function DigestiveDiagram() {
  return (
    <svg viewBox="0 0 380 440" role="img" aria-labelledby="digestive-title digestive-desc">
      <title id="digestive-title">사람의 소화계 구조</title>
      <desc id="digestive-desc">
        입, 식도, 위, 소장, 대장, 항문으로 이어지는 소화관과 침샘, 간, 쓸개, 이자의 위치를 나타낸 간단한 그림입니다.
      </desc>

      {/* 몸 실루엣 */}
      <path
        d="M180 14 C204 14 220 31 220 54 C220 71 211 85 198 91 L198 104 C229 108 254 122 260 148 L268 230 C273 280 270 342 262 392 C259 405 247 412 228 413 L132 413 C113 412 101 405 98 392 C90 342 87 280 92 230 L100 148 C106 122 131 108 162 104 L162 91 C149 85 140 71 140 54 C140 31 156 14 180 14 Z"
        fill="#fdf8f2"
        stroke="#c7b6a5"
        strokeWidth={2.2}
        strokeLinejoin="round"
      />

      {/* 식도 */}
      <path d="M180 68 C179 92 177 114 184 146" fill="none" stroke="#a17d68" strokeWidth={12} strokeLinecap="round" />
      <path d="M180 68 C179 92 177 114 184 146" fill="none" stroke="#f3cdb4" strokeWidth={8.5} strokeLinecap="round" />

      {/* 입 */}
      <path d="M168 63 Q180 72 192 63 Q180 57 168 63 Z" fill="#e9908a" stroke="#965652" strokeWidth={1.5} strokeLinejoin="round" />

      {/* 침샘 */}
      <g fill="#f4dd8a" stroke="#9d843c" strokeWidth={1.2}>
        <circle cx={152} cy={70} r={4.4} /><circle cx={159} cy={68} r={3.5} /><circle cx={157} cy={76} r={3.9} />
        <circle cx={208} cy={70} r={4.4} /><circle cx={201} cy={68} r={3.5} /><circle cx={203} cy={76} r={3.9} />
      </g>

      {/* 간 */}
      <path
        d="M124 150 C128 134 152 127 181 130 C198 132 208 139 205 150 C201 162 185 172 166 176 C147 180 131 170 125 160 C123 157 123 153 124 150 Z"
        fill="#dd9d8d"
        stroke="#935b4e"
        strokeWidth={1.8}
        strokeLinejoin="round"
      />

      {/* 쓸개 */}
      <path
        d="M157 172 C162 170 167 173 167 179 C167 186 170 193 165 198 C160 202 154 197 155 190 C156 184 154 177 157 172 Z"
        fill="#a8cb86"
        stroke="#5e7e45"
        strokeWidth={1.6}
        strokeLinejoin="round"
      />

      {/* 대장 */}
      <path
        d="M132 354 C127 340 126 318 127 286 L127 266 C127 253 135 247 149 247 L215 247 C229 247 237 255 237 268 L237 320 C237 336 228 345 216 351 C203 357 196 366 194 376"
        fill="none"
        stroke="#9d7d60"
        strokeWidth={20}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M132 354 C127 340 126 318 127 286 L127 266 C127 253 135 247 149 247 L215 247 C229 247 237 255 237 268 L237 320 C237 336 228 345 216 351 C203 357 196 366 194 376"
        fill="none"
        stroke="#e9cbab"
        strokeWidth={15}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M120 320 H134 M120 298 H134 M120 276 H134 M151 240 V254 M175 240 V254 M199 240 V254 M221 240 V254 M230 276 H244 M230 298 H244 M230 320 H244"
        fill="none"
        stroke="#b6906f"
        strokeWidth={1.5}
        strokeLinecap="round"
        opacity={0.8}
      />

      {/* 직장 · 항문 */}
      <path d="M194 372 C192 384 186 396 182 406" fill="none" stroke="#9d7d60" strokeWidth={15} strokeLinecap="round" />
      <path d="M194 372 C192 384 186 396 182 406" fill="none" stroke="#e9cbab" strokeWidth={10.5} strokeLinecap="round" />
      <ellipse cx={182} cy={408} rx={5} ry={2.4} fill="#c7847c" stroke="#8f514d" strokeWidth={1.2} />

      {/* 소장 */}
      <path
        d="M180 238 C196 238 202 247 194 256 C184 266 160 252 153 267 C146 282 198 268 201 282 C204 296 154 284 154 300 C154 316 203 300 202 316 C201 332 156 316 160 332 C163 345 190 338 192 346"
        fill="none"
        stroke="#ad8169"
        strokeWidth={16}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M180 238 C196 238 202 247 194 256 C184 266 160 252 153 267 C146 282 198 268 201 282 C204 296 154 284 154 300 C154 316 203 300 202 316 C201 332 156 316 160 332 C163 345 190 338 192 346"
        fill="none"
        stroke="#f8d7c0"
        strokeWidth={12}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* 이자 */}
      <path
        d="M156 224 C165 217 179 219 191 217 C204 215 217 212 226 216 C231 218 228 224 219 227 C206 231 190 229 178 232 C168 234 158 234 155 230 C153 228 154 226 156 224 Z"
        fill="#f2d98c"
        stroke="#9f823c"
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      <path d="M165 226 C180 224 203 221 219 221" fill="none" stroke="#b6984f" strokeWidth={1.2} strokeLinecap="round" strokeDasharray="3 3" />

      {/* 위 */}
      <path
        d="M184 146 C191 136 212 135 225 147 C240 161 244 187 231 201 C219 214 199 213 189 203 C182 196 183 185 186 176 C189 167 187 155 184 146 Z"
        fill="#f7c5ad"
        stroke="#a36c58"
        strokeWidth={1.8}
        strokeLinejoin="round"
      />

      {/* 기관 라벨 */}
      <Label text="침샘" tx={74} ty={75} anchor="end" px={153} py={71} d="M80 70 L148 71" />
      <Label text="간" tx={74} ty={155} anchor="end" px={128} py={150} d="M80 150 L123 150" />
      <Label text="쓸개" tx={74} ty={198} anchor="end" px={160} py={186} d="M80 193 L155 186" />
      <Label text="이자" tx={74} ty={231} anchor="end" px={160} py={226} d="M80 226 L155 226" />
      <Label text="대장" tx={74} ty={310} anchor="end" px={126} py={305} d="M80 305 L121 305" />
      <Label text="항문" tx={74} ty={409} anchor="end" px={181} py={408} d="M80 404 L176 408" />

      <Label text="입" tx={294} ty={55} anchor="start" px={189} py={66} d="M286 50 L194 63" />
      <Label text="식도" tx={294} ty={115} anchor="start" px={180} py={113} d="M286 110 L184 113" />
      <Label text="위" tx={294} ty={179} anchor="start" px={229} py={173} d="M286 174 L234 173" />
      <Label text="소장" tx={294} ty={319} anchor="start" px={196} py={311} d="M286 314 L202 312" />
    </svg>
  );
}

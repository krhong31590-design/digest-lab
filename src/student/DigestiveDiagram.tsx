/**
 * 사람 소화계 구조도 (중학교 과학 수준).
 * 소화관(입 → 식도 → 위 → 소장 → 대장 → 항문)과
 * 소화 보조 기관(침샘·간·쓸개·이자)의 위치와 대략적인 구조를 표현한다.
 * 실제 기관의 모양과 위치를 교육용으로 단순화한 그림이다.
 */

const STOMACH_PATH =
  'M224 155 C231 143 251 139 267 147 C287 157 296 180 288 199 C280 220 256 230 237 219 C228 214 224 204 222 192 C220 179 220 166 224 155 Z';
const LIVER_PATH =
  'M133 157 C140 139 166 131 196 134 C222 136 244 143 253 156 C258 164 252 175 241 181 C222 191 196 195 172 191 C154 188 141 179 135 169 C132 165 131 161 133 157 Z';
const PANCREAS_PATH =
  'M227 236 C236 228 252 231 268 227 C284 223 298 218 307 222 C312 225 307 232 296 235 C280 240 261 239 246 243 C236 246 225 245 223 241 C221 239 223 237 227 236 Z';
const COLON_PATH =
  'M158 394 C152 380 150 356 151 328 L151 292 C151 280 159 274 173 274 L271 274 C285 274 293 282 293 295 L293 348 C293 364 284 374 272 380 C259 386 251 396 248 409';
const SMALL_INTESTINE_PATH =
  'M237 219 C226 220 214 225 211 235 C208 247 219 256 232 256 C242 256 249 250 250 244 C252 252 248 262 238 268 C224 276 198 270 193 284 C190 296 216 288 231 294 C247 300 270 297 272 310 C275 323 243 307 226 313 C208 319 184 318 179 331 C174 344 207 337 225 341 C244 345 271 333 272 347 C274 362 241 350 223 356 C205 362 185 364 190 375 C195 386 220 374 234 379 C247 384 261 377 266 385';

type LabelProps = {
  text: string;
  x: number;
  y: number;
  side: 'left' | 'right';
  color: string;
  px: number;
  py: number;
};

function Label({ text, x, y, side, color, px, py }: LabelProps) {
  const startX = side === 'left' ? x + 60 : x;
  const d = `M${startX} ${y} L${px} ${py}`;
  return (
    <g>
      {/* 지시선: 흰 테두리를 먼저 그어 다른 기관 위를 지나도 잘 보이게 함 */}
      <path d={d} fill="none" stroke="#fffefc" strokeWidth={3.6} strokeLinecap="round" opacity={0.94} />
      <path d={d} fill="none" stroke="#75695d" strokeWidth={1.3} strokeLinecap="round" />
      <circle cx={px} cy={py} r={4.2} fill="#fffefc" />
      <circle cx={px} cy={py} r={2.5} fill="#3c3731" />

      {/* 라벨 알약 */}
      <rect x={x} y={y - 13.5} width={60} height={27} rx={13.5} fill="#fffefc" fillOpacity={0.95} stroke="#dcd3c7" strokeWidth={1} />
      <circle cx={x + 12} cy={y} r={3.6} fill={color} />
      <text x={x + 36} y={y + 4.6} textAnchor="middle" fontSize={14} fontWeight={700} fill="#2b2824">
        {text}
      </text>
    </g>
  );
}

export function DigestiveDiagram() {
  return (
    <svg viewBox="0 0 440 480" role="img" aria-labelledby="digestive-title digestive-desc">
      <title id="digestive-title">사람의 소화계 구조</title>
      <desc id="digestive-desc">
        입, 식도, 위, 소장, 대장, 항문으로 이어지는 소화관과 침샘, 간, 쓸개, 이자의 위치와 구조를 자세히 나타낸 그림입니다.
      </desc>

      <defs>
        <linearGradient id="skinGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#f5e9dc" />
          <stop offset="0.5" stopColor="#fdf8f2" />
          <stop offset="1" stopColor="#f4e7d9" />
        </linearGradient>
        <linearGradient id="liverGrad" x1="0.15" y1="0.1" x2="0.85" y2="0.95">
          <stop offset="0" stopColor="#e8ad9d" />
          <stop offset="0.55" stopColor="#d88f7e" />
          <stop offset="1" stopColor="#bf7667" />
        </linearGradient>
        <radialGradient id="stomachGrad" cx="0.42" cy="0.3" r="0.85">
          <stop offset="0" stopColor="#fcd8c2" />
          <stop offset="0.6" stopColor="#f3b99f" />
          <stop offset="1" stopColor="#e29a7f" />
        </radialGradient>
        <linearGradient id="colonGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f0d3b2" />
          <stop offset="1" stopColor="#ddb58d" />
        </linearGradient>
        <linearGradient id="intestineInner" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fbe2cf" />
          <stop offset="1" stopColor="#efc0a4" />
        </linearGradient>
        <linearGradient id="pancreasGrad" x1="0" y1="0" x2="1" y2="0.8">
          <stop offset="0" stopColor="#f6e2a0" />
          <stop offset="1" stopColor="#e7c96c" />
        </linearGradient>
        <linearGradient id="gallGrad" x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor="#b9d99b" />
          <stop offset="1" stopColor="#84b261" />
        </linearGradient>
        <radialGradient id="salivaGrad" cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#f9ecb7" />
          <stop offset="1" stopColor="#e8cf76" />
        </radialGradient>
        <filter id="organShadow" x="-25%" y="-25%" width="150%" height="150%">
          <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#5b4738" floodOpacity="0.2" />
        </filter>

        <clipPath id="stomachClip">
          <path d={STOMACH_PATH} />
        </clipPath>
        <clipPath id="liverClip">
          <path d={LIVER_PATH} />
        </clipPath>
        <clipPath id="pancreasClip">
          <path d={PANCREAS_PATH} />
        </clipPath>
      </defs>

      {/* 몸 실루엣 */}
      <path
        d="M220 16 C246 16 264 34 264 60 C264 78 255 93 241 99 L241 112 C276 116 304 130 312 158 L322 250 C328 308 325 374 316 430 C313 446 299 456 277 457 L163 457 C141 456 127 446 124 430 C115 374 112 308 118 250 L128 158 C136 130 164 116 199 112 L199 99 C185 93 176 78 176 60 C176 34 194 16 220 16 Z"
        fill="url(#skinGrad)"
        stroke="#cbb7a3"
        strokeWidth={2}
        strokeLinejoin="round"
      />
      {/* 목·어깨 음영 */}
      <path d="M192 101 Q220 113 248 101" fill="none" stroke="#d6bfa8" strokeWidth={2} strokeLinecap="round" opacity={0.55} />
      <path d="M179 126 Q193 135 207 130" fill="none" stroke="#d2bba4" strokeWidth={1.4} strokeLinecap="round" opacity={0.55} />
      <path d="M261 126 Q247 135 233 130" fill="none" stroke="#d2bba4" strokeWidth={1.4} strokeLinecap="round" opacity={0.55} />

      {/* 횡격막 위치 힌트 */}
      <path
        d="M129 180 C151 151 190 139 220 141 C252 139 291 151 311 180"
        fill="none"
        stroke="#cdb49d"
        strokeWidth={1.4}
        strokeDasharray="5 4"
        strokeLinecap="round"
        opacity={0.6}
      />

      {/* 입과 목 안쪽 */}
      <path d="M205 69 Q220 80 235 69 Q220 61 205 69 Z" fill="#a95856" stroke="#8d4b49" strokeWidth={1.4} strokeLinejoin="round" />
      <path d="M212 72 Q220 78 228 72 Q220 68 212 72 Z" fill="#ea9b97" />
      <path d="M209 67.5 Q220 65 231 67.5" fill="none" stroke="#fffaf4" strokeWidth={2.2} strokeLinecap="round" />

      {/* 침샘(귀밑샘·턱밑샘 무리) */}
      <g fill="url(#salivaGrad)" stroke="#9d843c" strokeWidth={1}>
        <circle cx={184} cy={80} r={5} /><circle cx={190} cy={78} r={4} /><circle cx={187} cy={87} r={4.5} /><circle cx={193} cy={85} r={3.4} />
        <circle cx={197} cy={95} r={3.8} /><circle cx={203} cy={96} r={3} /><circle cx={201} cy={101} r={3} />
        <circle cx={256} cy={80} r={5} /><circle cx={250} cy={78} r={4} /><circle cx={253} cy={87} r={4.5} /><circle cx={247} cy={85} r={3.4} />
        <circle cx={243} cy={95} r={3.8} /><circle cx={237} cy={96} r={3} /><circle cx={239} cy={101} r={3} />
      </g>
      <g fill="none" stroke="#c9ad62" strokeWidth={1.1} strokeLinecap="round" opacity={0.85}>
        <path d="M191 84 C197 83 203 79 208 75" />
        <path d="M249 84 C243 83 237 79 232 75" />
        <path d="M201 98 C205 94 208 91 210 87" />
        <path d="M239 98 C235 94 232 91 230 87" />
      </g>

      {/* 이자 */}
      <g filter="url(#organShadow)">
        <path d={PANCREAS_PATH} fill="url(#pancreasGrad)" stroke="#9f7f36" strokeWidth={1.4} strokeLinejoin="round" />
      </g>
      <g clipPath="url(#pancreasClip)">
        <g fill="#f8e8b5" stroke="#c9aa58" strokeWidth={0.8} opacity={0.85}>
          <ellipse cx={236} cy={236} rx={4} ry={3} /><ellipse cx={245} cy={233} rx={4.2} ry={3} />
          <ellipse cx={254} cy={236} rx={4} ry={2.8} /><ellipse cx={263} cy={231} rx={4} ry={2.8} />
          <ellipse cx={272} cy={234} rx={3.8} ry={2.7} /><ellipse cx={281} cy={229} rx={3.8} ry={2.6} />
          <ellipse cx={290} cy={231} rx={3.6} ry={2.5} /><ellipse cx={299} cy={226} rx={3.4} ry={2.4} />
          <ellipse cx={244} cy={239} rx={3.6} ry={2.4} /><ellipse cx={254} cy={231} rx={3.2} ry={2.3} />
          <ellipse cx={264} cy={235} rx={3.3} ry={2.3} /><ellipse cx={273} cy={229} rx={3.2} ry={2.2} />
          <ellipse cx={282} cy={233} rx={3.1} ry={2.2} /><ellipse cx={291} cy={227} rx={3} ry={2.1} />
          <ellipse cx={300} cy={222} rx={2.8} ry={2} />
        </g>
        <path d="M234 236 C254 234 278 231 301 224" fill="none" stroke="#a18036" strokeWidth={1.4} strokeDasharray="4 3" strokeLinecap="round" />
        <path d="M251 234 L256 228 M269 231 L274 225 M286 228 L291 223" fill="none" stroke="#a18036" strokeWidth={1} strokeLinecap="round" opacity={0.8} />
      </g>

      {/* 식도 */}
      <path d="M220 78 C219 102 214 126 221 155" fill="none" stroke="#a5765f" strokeWidth={13} strokeLinecap="round" />
      <path d="M220 78 C219 102 214 126 221 155" fill="none" stroke="#efc1a5" strokeWidth={9.5} strokeLinecap="round" />
      <path d="M218 86 C217 105 215 125 219 146" fill="none" stroke="#fff2e5" strokeWidth={2.2} strokeLinecap="round" opacity={0.55} />

      {/* 간 */}
      <g filter="url(#organShadow)">
        <path d={LIVER_PATH} fill="url(#liverGrad)" stroke="#93594c" strokeWidth={1.7} strokeLinejoin="round" />
      </g>
      <g clipPath="url(#liverClip)">
        <path d="M146 147 C170 138 205 139 232 148" fill="none" stroke="#fff5ef" strokeWidth={5} strokeLinecap="round" opacity={0.35} />
        <path d="M216 134 C211 152 210 173 215 194" fill="none" stroke="#ad6557" strokeWidth={1.7} strokeLinecap="round" opacity={0.72} />
        <g fill="none" stroke="#b56b5c" strokeWidth={1.2} strokeLinecap="round" opacity={0.32}>
          <path d="M169 160 C180 166 187 172 196 176" />
          <path d="M180 156 C188 164 199 165 209 164" />
          <path d="M188 170 C193 179 201 183 211 184" />
          <path d="M160 173 C171 176 181 181 189 187" />
        </g>
      </g>

      {/* 쓸개 */}
      <g filter="url(#organShadow)">
        <path d="M184 188 C190 185 197 188 198 196 C199 204 204 211 198 217 C191 221 183 215 184 206 C185 198 181 192 184 188 Z" fill="url(#gallGrad)" stroke="#5d8346" strokeWidth={1.4} strokeLinejoin="round" />
      </g>
      <path d="M188 192 C191 190 195 192 195 197" fill="none" stroke="#e8f5dc" strokeWidth={2} strokeLinecap="round" opacity={0.8} />

      {/* 담도(쓸개관 → 온쓸개관) */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M198 205 C207 203 213 210 213 220 C213 232 207 240 199 244" stroke="#7ba765" strokeWidth={2.4} opacity={0.9} />
        <path d="M215 180 C215 196 214 208 213 220" stroke="#7ba765" strokeWidth={2.1} opacity={0.85} />
      </g>

      {/* 위 */}
      <g filter="url(#organShadow)">
        <path d={STOMACH_PATH} fill="url(#stomachGrad)" stroke="#a36c58" strokeWidth={1.7} strokeLinejoin="round" />
      </g>
      <g clipPath="url(#stomachClip)" fill="none" stroke="#d38d73" strokeWidth={1.4} strokeLinecap="round" opacity={0.5}>
        <path d="M231 166 C239 169 246 178 246 188" />
        <path d="M229 180 C237 182 243 190 243 199" />
        <path d="M233 194 C239 193 246 198 250 206" />
        <path d="M248 153 C263 157 274 169 279 184" />
        <path d="M265 153 C279 163 285 180 280 197" />
        <path d="M274 164 C283 178 282 194 270 207" />
        <path d="M237 210 C250 218 267 214 278 204" />
      </g>
      <path d="M244 151 C260 151 276 162 281 178" fill="none" stroke="#fff7ef" strokeWidth={3} strokeLinecap="round" opacity={0.42} />
      <path d="M236 213 Q243 217 238 222" fill="none" stroke="#c78168" strokeWidth={2} strokeLinecap="round" opacity={0.8} />

      {/* 소장(십이지장에서 이어지는 창자 굽이) */}
      <g filter="url(#organShadow)">
        <path d={SMALL_INTESTINE_PATH} fill="none" stroke="#a8785e" strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" />
        <path d={SMALL_INTESTINE_PATH} fill="none" stroke="url(#intestineInner)" strokeWidth={11.5} strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <path d={SMALL_INTESTINE_PATH} fill="none" stroke="#fff0e2" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" opacity={0.42} />
      <path d={SMALL_INTESTINE_PATH} fill="none" stroke="#cf9f81" strokeWidth={1.1} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="2 6" opacity={0.45} />

      {/* 대장 */}
      <g filter="url(#organShadow)">
        <path d={COLON_PATH} fill="none" stroke="#9c7658" strokeWidth={22} strokeLinecap="round" strokeLinejoin="round" />
        <path d={COLON_PATH} fill="none" stroke="url(#colonGrad)" strokeWidth={17} strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <path d={COLON_PATH} fill="none" stroke="#f9e4c8" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" opacity={0.45} />
      <path d={COLON_PATH} fill="none" stroke="#bf9672" strokeWidth={1.2} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="5 5" opacity={0.55} />
      {/* 잘록한 주름(대장팽대) */}
      <g fill="none" stroke="#b58b6a" strokeWidth={1.5} strokeLinecap="round" opacity={0.85}>
        <path d="M141 316 Q147 319 142 323" />
        <path d="M161 340 Q155 343 160 347" />
        <path d="M141 364 Q147 367 142 371" />
        <path d="M161 384 Q155 386 160 389" />
        <path d="M186 264 Q189 270 184 274" />
        <path d="M210 284 Q213 278 208 274" />
        <path d="M234 264 Q237 270 232 274" />
        <path d="M258 284 Q261 278 256 274" />
        <path d="M282 266 Q284 272 278 274" />
        <path d="M303 308 Q297 311 302 315" />
        <path d="M283 330 Q289 333 284 337" />
        <path d="M303 352 Q297 355 302 359" />
        <path d="M283 371 Q289 374 284 378" />
      </g>

      {/* 직장 · 항문 */}
      <path d="M248 404 C246 420 235 436 222 446" fill="none" stroke="#9c7658" strokeWidth={17} strokeLinecap="round" />
      <path d="M248 404 C246 420 235 436 222 446" fill="none" stroke="#eac9a6" strokeWidth={12.5} strokeLinecap="round" />
      <path d="M246 408 C244 422 235 435 225 443" fill="none" stroke="#f9e4c8" strokeWidth={2.5} strokeLinecap="round" opacity={0.5} />
      <g fill="none" stroke="#b58b6a" strokeWidth={1.2} strokeLinecap="round" opacity={0.8}>
        <path d="M238 426 Q244 428 249 426" />
        <path d="M229 438 Q235 440 240 438" />
      </g>
      <ellipse cx={222} cy={448} rx={5.2} ry={2.5} fill="#c17b74" stroke="#8f514d" strokeWidth={1.2} />

      {/* 기관 라벨 */}
      <Label text="침샘" x={8} y={76} side="left" color="#d9b84e" px={188} py={84} />
      <Label text="간" x={8} y={150} side="left" color="#cf8474" px={145} py={151} />
      <Label text="쓸개" x={8} y={197} side="left" color="#8fbb6c" px={189} py={198} />
      <Label text="이자" x={8} y={239} side="left" color="#dfc25f" px={231} py={238} />
      <Label text="대장" x={8} y={338} side="left" color="#c99d78" px={149} py={338} />
      <Label text="항문" x={8} y={446} side="left" color="#c17b74" px={222} py={447} />

      <Label text="입" x={372} y={61} side="right" color="#d78882" px={232} py={71} />
      <Label text="식도" x={372} y={120} side="right" color="#e0aa8c" px={221} py={121} />
      <Label text="위" x={372} y={183} side="right" color="#e8a489" px={280} py={182} />
      <Label text="소장" x={372} y={335} side="right" color="#e6b69a" px={250} py={342} />
    </svg>
  );
}

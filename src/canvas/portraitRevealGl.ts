import {
    MAX_REVEALS,
    MAX_TRAIL,
    MOUSE_REVEAL_RADIUS,
    PORTRAIT_DEPTH,
    TRAIL_LIFETIME_MS,
    WAKE_BASE_HALFWIDTH,
    WAKE_GROWTH_HALFWIDTH,
    type AutoReveal,
    type CameraState,
    type PointerState,
    type PortraitRect,
    type TrailPoint,
} from './starfieldTypes';

const VERTEX_SHADER_SRC = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
    vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
    gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER_SRC = `
precision highp float;

varying vec2 vUv;

uniform sampler2D uColorTex;
uniform vec2 uResolution;
uniform vec4 uImageRect;
uniform vec3 uMouse;                 // x, y, strength

uniform vec4 uReveals[${MAX_REVEALS}];
uniform vec4 uTrail[${MAX_TRAIL}];   // xy = pos, z = visibility, w = halfwidth
uniform int uTrailCount;
uniform float uTime;

float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
        mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
        u.y
    );
}

void main() {
    vec2 pixel = vUv * uResolution;

    float reveal = 0.0;

    // ── Wake trail: filled widening band behind the pointer ───────
    for (int i = 0; i < ${MAX_TRAIL - 1}; i++) {
        if (i >= uTrailCount - 1) break;
        vec4 a = uTrail[i];
        vec4 b = uTrail[i + 1];
        vec2 seg = b.xy - a.xy;
        float segLen2 = dot(seg, seg);
        if (segLen2 > 0.01) {
            float h = clamp(dot(pixel - a.xy, seg) / segLen2, 0.0, 1.0);
            vec2 proj = a.xy + seg * h;
            float d = distance(pixel, proj);
            float hw = mix(a.w, b.w, h);
            float vis = mix(a.z, b.z, h);
            float segR = (1.0 - smoothstep(hw * 0.35, hw, d)) * vis;
            reveal = max(reveal, segR);
        }
    }

    // ── The "hand" ball itself ────────────────────────────────────
    if (uMouse.z > 0.01) {
        float d = distance(pixel, uMouse.xy);
        reveal = max(reveal, (1.0 - smoothstep(40.0, ${MOUSE_REVEAL_RADIUS.toFixed(1)}, d)) * uMouse.z);
    }

    // ── Autonomous traveling reveals (circles) ────────────────────
    for (int i = 0; i < ${MAX_REVEALS}; i++) {
        vec4 p = uReveals[i];
        float d = distance(pixel, p.xy);
        float r = 1.0 - smoothstep(p.z * 0.5, p.z, d);
        reveal = max(reveal, r * p.w);
    }

    // Liquid edge on the reveal mask
    float n1 = noise(pixel * 0.025 + uTime * 0.4);
    float n2 = noise(pixel * 0.06 - uTime * 0.3);
    float liquidEdge = (n1 + n2) * 0.5;
    reveal = smoothstep(0.0, 1.0, reveal * (0.65 + liquidEdge * 0.7));

    // Rect crop
    vec2 imageUV = (pixel - uImageRect.xy) / uImageRect.zw;
    float inRect = step(0.0, imageUV.x) * step(imageUV.x, 1.0) *
                   step(0.0, imageUV.y) * step(imageUV.y, 1.0);
    imageUV = clamp(imageUV, 0.0, 1.0);

    // Liquid UV distortion, applied only where revealed
    vec2 distortion = vec2(
        noise(pixel * 0.02 + uTime * 0.6) - 0.5,
        noise(pixel * 0.02 - uTime * 0.5 + 31.7) - 0.5
    ) * 0.012 * reveal;
    vec2 sampleUV = clamp(imageUV + distortion, 0.0, 1.0);

    vec4 color = texture2D(uColorTex, sampleUV);
    float a = color.a * reveal * inRect;

    gl_FragColor = vec4(color.rgb * a, a);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error('[useStarfieldCanvas] shader compile error:', gl.getShaderInfoLog(shader));
        gl.deleteShader(shader);
        return null;
    }
    return shader;
}

function createTextureFromImage(gl: WebGLRenderingContext, image: HTMLImageElement): WebGLTexture | null {
    const tex = gl.createTexture();
    if (!tex) return null;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return tex;
}

export interface PortraitRevealRenderParams {
    portraitRect: PortraitRect;
    camera: CameraState;
    dpr: number;
    pointer: PointerState;
    autoReveals: readonly AutoReveal[];
    pointerTrail: readonly TrailPoint[];
    now: number;
}

export class PortraitRevealGL {
    public readonly canvas: HTMLCanvasElement;
    private readonly gl: WebGLRenderingContext | null;
    private program: WebGLProgram | null = null;
    private positionBuffer: WebGLBuffer | null = null;
    private positionLoc = -1;
    private colorLoc: WebGLUniformLocation | null = null;
    private resolutionLoc: WebGLUniformLocation | null = null;
    private imageRectLoc: WebGLUniformLocation | null = null;
    private mouseLoc: WebGLUniformLocation | null = null;
    private revealsLoc: WebGLUniformLocation | null = null;
    private trailLoc: WebGLUniformLocation | null = null;
    private trailCountLoc: WebGLUniformLocation | null = null;
    private timeLoc: WebGLUniformLocation | null = null;
    private colorTexture: WebGLTexture | null = null;
    private ready = false;

    private readonly revealUniforms = new Float32Array(MAX_REVEALS * 4);
    private readonly trailUniforms = new Float32Array(MAX_TRAIL * 4);

    constructor() {
        this.canvas = document.createElement('canvas');
        this.gl = this.canvas.getContext('webgl', {
            alpha: true,
            antialias: false,
            premultipliedAlpha: true,
            powerPreference: 'high-performance',
        });

        const gl = this.gl;
        if (gl) {
            const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
            const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
            if (vs && fs) {
                this.program = gl.createProgram();
                if (this.program) {
                    gl.attachShader(this.program, vs);
                    gl.attachShader(this.program, fs);
                    gl.linkProgram(this.program);
                    if (gl.getProgramParameter(this.program, gl.LINK_STATUS)) {
                        gl.useProgram(this.program);

                        this.positionBuffer = gl.createBuffer();
                        gl.bindBuffer(gl.ARRAY_BUFFER, this.positionBuffer);
                        gl.bufferData(
                            gl.ARRAY_BUFFER,
                            new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
                            gl.STATIC_DRAW
                        );

                        this.positionLoc = gl.getAttribLocation(this.program, 'aPos');
                        this.colorLoc = gl.getUniformLocation(this.program, 'uColorTex');
                        this.resolutionLoc = gl.getUniformLocation(this.program, 'uResolution');
                        this.imageRectLoc = gl.getUniformLocation(this.program, 'uImageRect');
                        this.mouseLoc = gl.getUniformLocation(this.program, 'uMouse');
                        this.revealsLoc = gl.getUniformLocation(this.program, 'uReveals');
                        this.trailLoc = gl.getUniformLocation(this.program, 'uTrail');
                        this.trailCountLoc = gl.getUniformLocation(this.program, 'uTrailCount');
                        this.timeLoc = gl.getUniformLocation(this.program, 'uTime');

                        gl.clearColor(0, 0, 0, 0);
                        gl.disable(gl.BLEND);
                        gl.disable(gl.DEPTH_TEST);
                        this.ready = true;
                    } else {
                        console.error('[useStarfieldCanvas] program link error:', gl.getProgramInfoLog(this.program));
                        this.program = null;
                    }
                }
                gl.deleteShader(vs);
                gl.deleteShader(fs);
            }
        }

        if (!this.ready) {
            console.warn('[useStarfieldCanvas] WebGL unavailable — portrait reveal disabled.');
        }
    }

    public get isReady(): boolean {
        return this.ready && this.colorTexture !== null;
    }

    public resize(deviceWidth: number, deviceHeight: number): void {
        this.canvas.width = deviceWidth;
        this.canvas.height = deviceHeight;
    }

    public setColorImage(image: HTMLImageElement): void {
        if (!this.gl || !this.ready) return;
        if (this.colorTexture) {
            this.gl.deleteTexture(this.colorTexture);
        }
        this.colorTexture = createTextureFromImage(this.gl, image);
    }

    public render({
        portraitRect,
        camera,
        dpr,
        pointer,
        autoReveals,
        pointerTrail,
        now,
    }: PortraitRevealRenderParams): boolean {
        const gl = this.gl;
        if (!this.ready || !gl || !this.program || !this.colorTexture) return false;

        const hasTrail = pointerTrail.length >= 2;
        const anyReveal = pointer.strength > 0.005 || autoReveals.length > 0 || hasTrail;
        if (!anyReveal) return false;

        gl.viewport(0, 0, this.canvas.width, this.canvas.height);
        gl.clear(gl.COLOR_BUFFER_BIT);

        gl.useProgram(this.program);

        gl.bindBuffer(gl.ARRAY_BUFFER, this.positionBuffer);
        gl.enableVertexAttribArray(this.positionLoc);
        gl.vertexAttribPointer(this.positionLoc, 2, gl.FLOAT, false, 0, 0);

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.colorTexture);
        gl.uniform1i(this.colorLoc, 0);

        gl.uniform2f(this.resolutionLoc, this.canvas.width, this.canvas.height);

        gl.uniform4f(
            this.imageRectLoc,
            (portraitRect.x + camera.x * PORTRAIT_DEPTH) * dpr,
            (portraitRect.y + camera.y * PORTRAIT_DEPTH) * dpr,
            portraitRect.w * dpr,
            portraitRect.h * dpr
        );

        gl.uniform3f(
            this.mouseLoc,
            pointer.active ? pointer.x * dpr : -9999,
            pointer.active ? pointer.y * dpr : -9999,
            pointer.strength
        );

        // Auto reveals
        this.revealUniforms.fill(0);
        const n = Math.min(autoReveals.length, MAX_REVEALS);
        for (let i = 0; i < n; i++) {
            const r = autoReveals[i];
            const o = i * 4;
            this.revealUniforms[o] = r.x * dpr;
            this.revealUniforms[o + 1] = r.y * dpr;
            this.revealUniforms[o + 2] = r.radius * dpr;
            this.revealUniforms[o + 3] = r.strength;
        }
        gl.uniform4fv(this.revealsLoc, this.revealUniforms);

        // Wake trail
        let trailCount = 0;
        this.trailUniforms.fill(0);
        for (let i = 0; i < pointerTrail.length; i++) {
            const pt = pointerTrail[i];
            const age = (now - pt.spawnTime) / TRAIL_LIFETIME_MS;
            if (age >= 1) continue;

            const vis = Math.pow(1 - age, 0.85);
            const hw = (WAKE_BASE_HALFWIDTH + age * WAKE_GROWTH_HALFWIDTH) * dpr;

            const o = trailCount * 4;
            this.trailUniforms[o] = pt.x * dpr;
            this.trailUniforms[o + 1] = pt.y * dpr;
            this.trailUniforms[o + 2] = vis;
            this.trailUniforms[o + 3] = hw;
            trailCount++;
        }
        gl.uniform4fv(this.trailLoc, this.trailUniforms);
        gl.uniform1i(this.trailCountLoc, trailCount);

        gl.uniform1f(this.timeLoc, now * 0.001);

        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        return true;
    }

    public dispose(): void {
        const gl = this.gl;
        if (!gl) return;
        if (this.colorTexture) gl.deleteTexture(this.colorTexture);
        if (this.positionBuffer) gl.deleteBuffer(this.positionBuffer);
        if (this.program) gl.deleteProgram(this.program);
        this.colorTexture = null;
        this.positionBuffer = null;
        this.program = null;
        this.ready = false;
    }
}
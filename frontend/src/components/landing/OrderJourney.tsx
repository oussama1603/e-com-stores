'use client';

import { Bell, Check, Package, Pause, Play, RotateCcw, Shirt, Sheet } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { cn } from '@/lib/cn';
import s from './OrderJourney.module.css';

const ACTS = ['Order placed', 'You are told', 'Packed', 'Shipped', 'Delivered'];

/** Length of one loop, matching --dur in the CSS. */
const LOOP_MS = 16000;
/** How many times the scene plays before it stops on its own. */
const PLAYS = 2;
/** Where the scene rests when it stops: the "Delivered!" frame. */
const REST_AT = 0.955;

const CONFETTI = [
  { x: '-22cqw', y: '-14cqw', c: '#7c3aed' },
  { x: '20cqw', y: '-16cqw', c: '#a78bfa' },
  { x: '-26cqw', y: '6cqw', c: '#c4b5fd' },
  { x: '25cqw', y: '8cqw', c: '#8b5cf6' },
  { x: '-10cqw', y: '-22cqw', c: '#ddd6fe' },
  { x: '12cqw', y: '-20cqw', c: '#6d28d9' },
  { x: '-30cqw', y: '-4cqw', c: '#a78bfa' },
  { x: '30cqw', y: '-2cqw', c: '#7c3aed' },
];

function Caption({ n, children }: { n: number; children: string }) {
  return (
    <div className={s.caption}>
      <span className={s.captionNum}>{n}</span>
      {children}
    </div>
  );
}

/**
 * The landing page's "intro video": an animated scene (HTML and CSS, no video
 * file) that follows one order from the shopper's tap to the doorstep.
 */
export function OrderJourney() {
  const ref = useRef<HTMLElement>(null);
  const [playing, setPlaying] = useState(true);
  const [ended, setEnded] = useState(false);
  const [inView, setInView] = useState(true);
  const [run, setRun] = useState(0);
  const elapsed = useRef(0);
  const running = playing && inView && !ended;

  // Pause while the scene is scrolled out of view.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setInView(!!entry?.isIntersecting), {
      threshold: 0.2,
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Count play time; after PLAYS loops, stop on the "Delivered!" frame.
  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      elapsed.current += now - last;
      last = now;
      if (elapsed.current >= LOOP_MS * (PLAYS - 1 + REST_AT)) {
        ref.current?.getAnimations({ subtree: true }).forEach((animation) => {
          animation.pause();
          animation.currentTime = LOOP_MS * REST_AT;
        });
        setEnded(true);
      }
    }, 200);
    return () => window.clearInterval(timer);
  }, [running]);

  const replay = () => {
    elapsed.current = 0;
    setEnded(false);
    setPlaying(true);
    setRun((n) => n + 1);
  };

  const toggle = () => (ended ? replay() : setPlaying((p) => !p));
  const label = ended ? 'Replay' : playing ? 'Pause' : 'Play';
  const Icon = ended ? RotateCcw : playing ? Pause : Play;

  return (
    <figure
      ref={ref}
      className={cn(s.player, !running && s.paused, 'm-0')}
      aria-label="Animation: an order is placed, the store owner is notified, the order is packed, shipped and delivered."
    >
      <div className={s.chrome} aria-hidden>
        <span className={s.dot} />
        <span className={s.dot} />
        <span className={s.dot} />
        <span className="ms-2">yourstore.multistore.app</span>
      </div>

      <div key={`stage-${run}`} className={s.stage} aria-hidden onClick={toggle}>
        {/* Act 1 */}
        <div className={cn(s.scene, s.s1)}>
          <Caption n={1}>A customer orders</Caption>
          <div className={s.phone}>
            <span className={s.phoneBar} />
            <div className={s.phoneImage}>
              <Shirt style={{ width: '9cqw', height: '9cqw' }} strokeWidth={1.5} />
            </div>
            <span className={s.phoneLine} />
            <span className={s.phoneLine} style={{ width: '60%' }} />
            <span className={s.phonePrice}>2 900 DA</span>
            <div className={s.orderBtn}>
              Order now
              <span className={s.ripple} />
            </div>
            <span className={s.finger} />
          </div>
          <div className={s.toast}>
            <span className={s.okDot}>
              <Check style={{ width: '1.8cqw', height: '1.8cqw' }} strokeWidth={3} />
            </span>
            Order #1042 confirmed
          </div>
        </div>

        {/* Act 2 */}
        <div className={cn(s.scene, s.s2)}>
          <Caption n={2}>You get it instantly</Caption>
          <div className={s.ownerRow}>
            <div className={s.notice}>
              <div className={s.noticeTitle}>
                <span className={s.bell}>
                  <Bell style={{ width: '2cqw', height: '2cqw' }} />
                </span>
                New order #1042
              </div>
              <div className={s.noticeLines}>
                <span>
                  Customer <b>Amina B.</b>
                </span>
                <span>
                  Delivery <b>Home · Oran</b>
                </span>
                <span>
                  Total <b>3 500 DA</b>
                </span>
              </div>
            </div>
            <div className={s.sheet}>
              <div className={s.sheetHead}>
                <Sheet style={{ width: '1.8cqw', height: '1.8cqw' }} />
                Orders sheet
              </div>
              <div className={s.sheetGrid}>
                <span className={s.sheetTitle}>#</span>
                <span className={s.sheetTitle}>Customer</span>
                <span className={s.sheetTitle}>Wilaya</span>
                <span className={s.sheetTitle}>Total</span>
                <span>1040</span>
                <span>Yacine K.</span>
                <span>Alger</span>
                <span>4 200</span>
                <span>1041</span>
                <span>Sara M.</span>
                <span>Blida</span>
                <span>1 800</span>
                <span className={s.newRow}>1042</span>
                <span className={s.newRow}>Amina B.</span>
                <span className={s.newRow}>Oran</span>
                <span className={s.newRow}>3 500</span>
              </div>
            </div>
          </div>
        </div>

        {/* Act 3 */}
        <div className={cn(s.scene, s.s3)}>
          <Caption n={3}>It gets packed</Caption>
          <div className={s.packing}>
            <span className={s.boxBack} />
            <span className={s.item}>
              <Shirt style={{ width: '5cqw', height: '5cqw' }} strokeWidth={1.5} />
            </span>
            <span className={s.boxFront} />
            <span className={s.lid} />
            <span className={s.tape} />
            <span className={s.label}>
              #1042
              <br />
              ORAN
            </span>
            <span className={s.sparkle} style={{ top: '6cqw', insetInlineStart: '-2cqw' }} />
            <span
              className={s.sparkle}
              style={{ top: '2cqw', insetInlineEnd: '0cqw', animationDelay: '0.2s' }}
            />
            <span
              className={s.sparkle}
              style={{ top: '12cqw', insetInlineEnd: '-4cqw', animationDelay: '0.4s' }}
            />
          </div>
        </div>

        {/* Act 4 */}
        <div className={cn(s.scene, s.s4)}>
          <Caption n={4}>On its way</Caption>
          <span className={s.road} />
          <div className={s.truck}>
            <span className={s.speed} style={{ bottom: '10cqw' }} />
            <span className={s.speed} style={{ bottom: '7cqw', width: '4cqw' }} />
            <div className={s.cargo}>
              <Package style={{ width: '2.6cqw', height: '2.6cqw' }} />
              #1042
            </div>
            <span className={s.cab} />
            <span className={s.wheel} style={{ insetInlineStart: '3cqw' }} />
            <span className={s.wheel} style={{ insetInlineStart: '14cqw' }} />
            <span className={s.wheel} style={{ insetInlineEnd: '2.4cqw' }} />
          </div>
        </div>

        {/* Act 5 */}
        <div className={cn(s.scene, s.s5)}>
          <div className={s.done}>
            <span className={s.check}>
              <Check style={{ width: '7cqw', height: '7cqw' }} strokeWidth={3} />
            </span>
            <span className={s.doneTitle}>Delivered!</span>
            <span className={s.doneText}>Paid, packed and at the door. On to the next one.</span>
          </div>
          {CONFETTI.map((piece, index) => (
            <span
              key={index}
              className={s.confetti}
              style={{ background: piece.c, '--x': piece.x, '--y': piece.y } as CSSProperties}
            />
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={toggle}
        aria-label={`${label} animation`}
        className={cn(s.control, (ended || !playing) && s.controlBig)}
      >
        <Icon className="size-4" aria-hidden />
        <span>{label}</span>
      </button>

      <figcaption key={`timeline-${run}`} className={s.controls}>
        <div className={s.chips} aria-hidden>
          {ACTS.map((act, index) => (
            <span key={act} className={s.chip}>
              <span className={cn(s.chipFill, s[`c${index + 1}`])} />
              <span>{act}</span>
            </span>
          ))}
        </div>
      </figcaption>
    </figure>
  );
}

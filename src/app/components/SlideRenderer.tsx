import React from 'react';
import type { Slide, Direction, TableSpec } from '../types/presentation';
import Reveal from './Reveal';
import StrategiesReveal from './StrategiesReveal';
import WorldsGrid from './WorldsGrid';
import FlowDiagram from './FlowDiagram';
import GithubHierarchy from './GithubHierarchy';
import CardGrid from './CardGrid';
import AgendaSlide from './AgendaSlide';
import MediaSlide, { MediaRow } from './MediaSlide';
import CodeBlock from './CodeBlock';
import ImageCompare from './ImageCompare';
import ImageSwap from './ImageSwap';
import SectionLink from './SectionLink';
import VocabReveal from './VocabReveal';
import QuoteBlock from './QuoteBlock';
import PipelineDiagram from './PipelineDiagram';
import { renderText } from '../utils/renderText';

// One three-column table, rendered the same way whether it stands on its own as
// a `comparison-table` slide or sits folded inside a `collapsible`.
function renderTable(spec: TableSpec) {
  return (
    <div className="comparison-table-wrap">
      <table className="comparison-table">
        <thead>
          <tr>
            <th>{spec.col1}</th>
            <th>{spec.col2}</th>
            <th>{spec.col3}</th>
          </tr>
        </thead>
        <tbody>
          {spec.rows.map((row, i) => (
            <tr key={i}>
              <td className="comparison-table-pillar">{row.pillar}</td>
              <td>{renderText(row.missions)}</td>
              <td>{renderText(row.claudeCode)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface Props {
  slide: Slide;
  slideStart: number;
  step: number;
}

export default function SlideRenderer({ slide, slideStart, step }: Props) {
  const dir = ((slide as { direction?: Direction }).direction ?? 'up') as Direction;

  switch (slide.type) {
    case 'intro':
      return (
        <Reveal stepNum={slideStart} direction="scale">
          <div className="intro-section">
            <div className="intro-eyebrow">{slide.eyebrow}</div>
            <h1 className="intro-title">
              {slide.titleLine1}<br /><span>{slide.titleLine2}</span>
            </h1>
            {slide.version && <div className="intro-version">{slide.version}</div>}
            <p className="intro-subtitle">{slide.subtitle}</p>
            <div className="intro-click">
              <span>👆</span>
              <span>Click anywhere to begin</span>
            </div>
          </div>
        </Reveal>
      );

    case 'ending':
      return (
        <Reveal stepNum={slideStart} direction="scale">
          <div className="ending-section">
            <div className="ending-eyebrow">{slide.eyebrow}</div>
            <h2 className="ending-title">{slide.title}</h2>
            <p className="ending-subtitle">{slide.subtitle}</p>
            {slide.punchline && <p className="ending-punchline">{slide.punchline}</p>}
            <div className="ending-chips">
              {slide.chips.map((chip, i) => (
                <span key={i} className="ending-chip">{chip}</span>
              ))}
            </div>
          </div>
        </Reveal>
      );

    case 'section-header':
      return (
        <>
          {slide.showDivider && <div className="section-divider" />}
          <Reveal stepNum={slideStart} direction={dir}>
            <div className="section-block">
              <span className="section-tag">{slide.tag}</span>
              <div className="section-header">
                <h2>
                  {slide.heading}
                  <SectionLink step={slideStart} label={slide.heading} />
                </h2>
                <div className="section-header-underline" />
              </div>
              {slide.subheading && <p className="section-subheading">{slide.subheading}</p>}
            </div>
          </Reveal>
        </>
      );

    case 'chapter-header':
      return (
        <Reveal stepNum={slideStart} direction={dir}>
          <div className="chapter-header">
            {slide.label && <span className="chapter-header-label">{slide.label}</span>}
            <h2 className="chapter-header-heading">
              {slide.heading}
              <SectionLink step={slideStart} label={slide.heading} />
            </h2>
          </div>
        </Reveal>
      );

    case 'subheading':
      return (
        <Reveal stepNum={slideStart} direction={dir}>
          <div className="slide-subheading">
            <h3 className="slide-subheading-text">{slide.text}</h3>
            {slide.note && <p className="slide-subheading-note">{slide.note}</p>}
          </div>
        </Reveal>
      );

    case 'label':
      return (
        <Reveal stepNum={slideStart} direction={dir}>
          <div className="slide-label-wrap">
            <div className="section-tag" style={{ fontSize: '12px' }}>{slide.text}</div>
          </div>
        </Reveal>
      );

    case 'bullet':
      return (
        <Reveal stepNum={slideStart} direction={dir}>
          <div className="bullet-item">
            {/* Through renderText so an icon can be an image as well as a character. */}
            <span className="bullet-icon">{renderText(slide.icon)}</span>
            <span>{renderText(slide.text)}</span>
          </div>
        </Reveal>
      );

    case 'bullet-sub':
      return (
        <Reveal stepNum={slideStart} direction={dir}>
          <div className="bullet-sub-item">{renderText(slide.text)}</div>
        </Reveal>
      );

    case 'collapsible':
      return (
        <Reveal stepNum={slideStart} direction={dir}>
          <details className="caveat" onClick={e => e.stopPropagation()}>
            <summary className="caveat-summary">{slide.summary}</summary>
            <div className="caveat-body">
              {/* A plain string stays a paragraph; an object becomes its own card,
                  for a set of points that should still read as separate things
                  once the collapsible is opened. */}
              {slide.items.map((it, i) => {
                if (typeof it === 'string') return <p key={i} className="caveat-para">{renderText(it)}</p>;
                if ('table' in it) return <div key={i} className="caveat-table">{renderTable(it.table)}</div>;
                return (
                  <div key={i} className="bullet-item caveat-card">
                    {it.icon && <span className="bullet-icon">{renderText(it.icon)}</span>}
                    <span>{renderText(it.text)}</span>
                  </div>
                );
              })}
            </div>
          </details>
        </Reveal>
      );

    case 'bullet-sub-no':
      // A caveat with `collapsed` set folds behind a one-line summary. The text
      // stays on the record; it just stops competing with the argument.
      return (
        <Reveal stepNum={slideStart} direction={dir}>
          {slide.collapsed ? (
            <details className="caveat" onClick={e => e.stopPropagation()}>
              <summary className="caveat-summary">{slide.collapsed}</summary>
              <div className="caveat-body">{renderText(slide.text)}</div>
            </details>
          ) : (
            <div className="bullet-sub-item bullet-sub-item--no">{renderText(slide.text)}</div>
          )}
        </Reveal>
      );

    case 'question':
      return (
        <Reveal stepNum={slideStart} direction={dir}>
          <div className="question-card">
            <div className="question-icon">?</div>
            <div className="question-text">{slide.text}</div>
          </div>
        </Reveal>
      );

    case 'question-sub':
      return (
        <Reveal stepNum={slideStart} direction={dir}>
          <div className="question-card sub">
            <div className="question-icon">?</div>
            <div className="question-text">{slide.text}</div>
          </div>
        </Reveal>
      );

    case 'answer': {
      const isYes = slide.variant === 'yes';
      const iconContent = slide.icon ?? (isYes ? '✓' : '→');
      const iconStyle: React.CSSProperties = isYes
        ? { background: 'var(--gold)', color: 'var(--navy-dark)' }
        : { background: 'var(--navy-mid)' };
      return (
        <Reveal stepNum={slideStart} direction={dir}>
          <div className={`answer-card ${slide.variant ?? 'yes'}`}>
            <div className="answer-icon" style={iconStyle}>{iconContent}</div>
            {slide.big
              ? <div className="answer-big-yes">{slide.text}</div>
              : <span className="answer-text">{renderText(slide.text)}</span>
            }
          </div>
        </Reveal>
      );
    }

    case 'highlight': {
      const card = (
        <Reveal stepNum={slideStart} direction={dir}>
          <div className="highlight-card">
            <span className="highlight-icon">{slide.icon}</span>
            {renderText(slide.text)}
          </div>
        </Reveal>
      );
      return slide.collapsed ? (
        <Reveal stepNum={slideStart} direction={dir}>
          <details className="caveat" onClick={e => e.stopPropagation()}>
            <summary className="caveat-summary">{slide.collapsed}</summary>
            <div className="caveat-body caveat-body--table">{card}</div>
          </details>
        </Reveal>
      ) : card;
    }

    case 'cta':
      return (
        <Reveal stepNum={slideStart} direction={dir}>
          <div className="cta-card">{renderText(slide.text)}</div>
        </Reveal>
      );

    case 'milestone':
      return (
        <Reveal stepNum={slideStart} direction={dir}>
          <div className="milestone-card">
            <span className="milestone-icon">{slide.icon}</span>
            <div>
              {slide.href ? (
                <a className="milestone-label milestone-label--link" href={slide.href} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()}>{slide.label}</a>
              ) : (
                <div className="milestone-label">{slide.label}</div>
              )}
              {slide.text && <div className="milestone-text">{renderText(slide.text)}</div>}
            </div>
          </div>
        </Reveal>
      );

    case 'demo':
      return (
        <Reveal stepNum={slideStart} direction={dir}>
          <div className="demo-item">
            <span className="demo-badge">▶ Demo</span>
            {slide.href ? (
              <a
                href={slide.href}
                target="_blank"
                rel="noopener noreferrer"
                className="demo-item-link"
                onClick={e => e.stopPropagation()}
              >
                {slide.text}
              </a>
            ) : (
              <span className="demo-item-text">{slide.text}</span>
            )}
          </div>
        </Reveal>
      );

    case 'numbered-step':
      return (
        <Reveal stepNum={slideStart} direction={dir}>
          <div className="step-item">
            <div className="step-num">{slide.number}</div>
            <div className="step-content">
              {slide.icon && <span style={{ marginRight: '8px' }}>{slide.icon}</span>}
              {renderText(slide.text)}
            </div>
          </div>
        </Reveal>
      );

    case 'worlds-title':
      return (
        <Reveal stepNum={slideStart} direction={dir}>
          <div className="worlds-title">
            <span>{slide.icon}</span>
            <span>{slide.text}</span>
          </div>
        </Reveal>
      );

    case 'worlds-grid':
      return <WorldsGrid {...slide} slideStart={slideStart} step={step} />;

    case 'strategies-reveal':
      return <StrategiesReveal strategies={slide.strategies} slideStart={slideStart} step={step} />;

    case 'flow-diagram':
      return <FlowDiagram inputs={slide.inputs} slideStart={slideStart} step={step} />;

    case 'check': {
      const isWholeDoc = slide.badge === 'whole-doc';
      return (
        <Reveal stepNum={slideStart} direction={dir}>
          <div className={`check-card${isWholeDoc ? ' check-card--doc' : ''}`}>
            <div className="check-card-icon">{slide.icon}</div>
            <div className="check-card-body">
              <div className="check-card-title">{slide.title}</div>
              <div className="check-card-desc">{slide.desc}</div>
            </div>
            <div className={`check-card-badge ${isWholeDoc ? 'whole-doc' : 'per-section'}`}>
              {isWholeDoc ? 'Whole doc' : 'Per section'}
            </div>
          </div>
        </Reveal>
      );
    }

    case 'checks-divider':
      return (
        <Reveal stepNum={slideStart} direction={dir}>
          <div className="checks-divider">{slide.text}</div>
        </Reveal>
      );

    case 'score': {
      const levelMap = {
        slightly: { cls: 'score-green', label: 'Slightly complex' },
        moderately: { cls: 'score-amber', label: 'Moderately complex' },
        very: { cls: 'score-orange', label: 'Very complex' },
        exceedingly: { cls: 'score-red', label: 'Exceedingly complex' },
      };
      const { cls, label } = levelMap[slide.level];
      return (
        <Reveal stepNum={slideStart} direction={dir}>
          <div className={`score-card ${cls}`}>
            <div className="score-card-icon">{slide.icon}</div>
            <div>
              <div className="score-card-level">{label}</div>
              <div className="score-card-desc">{slide.text}</div>
            </div>
          </div>
        </Reveal>
      );
    }

    case 'demo-video':
      return (
        <Reveal stepNum={slideStart} direction={dir}>
          <div className="demo-video-placeholder">
            <div className="demo-video-play">▶</div>
            <div className="demo-video-label">Demo video</div>
          </div>
        </Reveal>
      );

    case 'github-hierarchy':
      return <GithubHierarchy levels={slide.levels} slideStart={slideStart} step={step} />;

    case 'supported-by':
      return (
        <Reveal stepNum={slideStart} direction={dir}>
          <div className="supported-by">
            <div className="supported-by-label">Supported by</div>
            <div className="supported-by-chips">
              {slide.models.map(m => (
                <span key={m} className="supported-by-chip">{m}</span>
              ))}
            </div>
            {slide.note && <div className="supported-by-note">{slide.note}</div>}
          </div>
        </Reveal>
      );

    case 'image':
      return (
        <Reveal stepNum={slideStart} direction={dir}>
          <div className="slide-image-wrap">
            <img
              src={`${process.env.NEXT_PUBLIC_ASSET_PREFIX ?? ''}${slide.src}`}
              alt={slide.alt}
              className="slide-image"
            />
            {slide.caption && <div className="slide-image-caption">{renderText(slide.caption)}</div>}
          </div>
        </Reveal>
      );

    case 'image-row': {
      // One image per click. Images not yet revealed still occupy their slot, so
      // the first does not sit centred and then jump sideways when the second lands.
      const shown = slide.atOnce ? slide.images.length : step - slideStart + 1;
      return (
        <div
          className="slide-image-row"
          style={slide.maxWidth ? { width: `min(${slide.maxWidth}px, 94vw)` } : undefined}
        >
          {slide.images.map((im, i) => {
            const visible = i < shown;
            const body = (
              <>
                {im.prompt && <div className="slide-image-row-prompt">{renderText(im.prompt)}</div>}
                <img
                  src={`${process.env.NEXT_PUBLIC_ASSET_PREFIX ?? ''}${im.src}`}
                  alt={im.alt}
                  className="slide-image"
                />
                {im.caption && <figcaption className="slide-image-caption">{renderText(im.caption)}</figcaption>}
              </>
            );
            return (
              <figure
                key={i}
                className={`slide-image-row-item${visible ? '' : ' slide-image-row-item--pending'}`}
                aria-hidden={visible ? undefined : true}
              >
                {visible ? <Reveal stepNum={slideStart + i} direction={dir}>{body}</Reveal> : body}
              </figure>
            );
          })}
        </div>
      );
    }

    case 'image-swap':
      return (
        <Reveal stepNum={slideStart} direction={dir}>
          <ImageSwap
            first={slide.first}
            second={slide.second}
            firstLabel={slide.firstLabel}
            secondLabel={slide.secondLabel}
            swapped={step > slideStart}
          />
        </Reveal>
      );

    case 'image-compare':
      return (
        <Reveal stepNum={slideStart} direction={dir}>
          <ImageCompare images={slide.images} left={slide.left} right={slide.right} caption={slide.caption} zoomable={slide.zoomable} />
        </Reveal>
      );

    case 'interleaved-parts': {
      // One part per click, in the order the model emitted them. The index down
      // the left is the real position in the response's parts array.
      const shown = step - slideStart + 1;
      return (
        <div className="parts-stream">
          {slide.parts.map((part, i) => {
            const visible = i < shown;
            const body = (
              <div className="parts-row">
                <div className="parts-gutter">
                  <span className="parts-index">[{i}]</span>
                  <span className={`parts-kind parts-kind--${part.kind}`}>{part.kind}</span>
                </div>
                <div className="parts-body">
                  {part.kind === 'text'
                    ? <p className="parts-text">{renderText(part.text ?? '')}</p>
                    : <img
                        src={`${process.env.NEXT_PUBLIC_ASSET_PREFIX ?? ''}${part.src}`}
                        alt={part.alt ?? ''}
                        className="parts-image"
                      />}
                </div>
              </div>
            );
            return (
              <div
                key={i}
                className={`parts-item${visible ? '' : ' parts-item--pending'}`}
                aria-hidden={visible ? undefined : true}
              >
                {visible ? <Reveal stepNum={slideStart + i} direction={dir}>{body}</Reveal> : body}
              </div>
            );
          })}
          {slide.note && <p className="parts-note">{renderText(slide.note)}</p>}
        </div>
      );
    }

    case 'comparison-table': {
      const table = renderTable(slide);
      return (
        <Reveal stepNum={slideStart} direction={dir}>
          {slide.collapsed ? (
            <details className="caveat caveat--table" onClick={e => e.stopPropagation()}>
              <summary className="caveat-summary">{slide.collapsed}</summary>
              <div className="caveat-body caveat-body--table">{table}</div>
            </details>
          ) : table}
        </Reveal>
      );
    }

    case 'media':
      return (
        <MediaSlide
          src={slide.src}
          alt={slide.alt}
          caption={slide.caption}
          maxWidth={slide.maxWidth}
          volume={slide.volume}
          trimEnd={slide.trimEnd}
          speed={slide.speed}
          direction={dir}
          slideStart={slideStart}
        />
      );

    case 'media-row':
      return (
        <MediaRow
          items={slide.items}
          caption={slide.caption}
          speed={slide.speed}
          volume={slide.volume}
          direction={dir}
          slideStart={slideStart}
        />
      );

    case 'quote':
      return (
        <QuoteBlock
          source={slide.source}
          text={slide.text}
          items={slide.items}
          direction={dir}
          slideStart={slideStart}
        />
      );

    case 'agenda':
      return <AgendaSlide {...slide} slideStart={slideStart} step={step} />;

    case 'card-grid':
      return (
        <CardGrid
          cards={slide.cards}
          columns={slide.columns}
          highlight={slide.highlight}
          highlightNote={slide.highlightNote}
          slideStart={slideStart}
          step={step}
        />
      );

    case 'pipeline':
      return (
        <PipelineDiagram
          stages={slide.stages}
          prototypeFrom={slide.prototypeFrom}
          prototypeLabel={slide.prototypeLabel}
          backLabel={slide.backLabel}
          legend={slide.legend}
          slideStart={slideStart}
          step={step}
        />
      );

    case 'vocab-reveal':
      return (
        <VocabReveal
          rows={slide.rows}
          termHeader={slide.termHeader}
          sayHeader={slide.sayHeader}
          slideStart={slideStart}
          step={step}
        />
      );

    case 'code-block':
      return (
        <CodeBlock
          code={slide.code}
          filename={slide.filename}
          note={slide.note}
          annotations={slide.annotations}
          direction={dir}
          slideStart={slideStart}
        />
      );

    default:
      return null;
  }
}

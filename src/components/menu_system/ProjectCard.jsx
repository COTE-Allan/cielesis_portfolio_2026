import {useEffect, useRef} from 'react';
import {t} from '../../i18n/i18n';
import {Button} from '../button/Button';
import {RoundIcon} from '../icons/RoundIcon';
import {Modal} from '../modal/Modal';
import {loadSound, playJingle} from '../sound/sound';
import {ProjectMenu} from './ProjectMenu';
import '../tooltip/Tooltip.scss';
import './ProjectCard.scss';

// safari draws the transparent parts of a webm in black.
const SUPPORTS_ALPHA_WEBM = !/^((?!chrome|android).)*safari/i.test(navigator.userAgent);
const SMALL_SCREEN = matchMedia('(max-width: 1024px)').matches;

// sets the source itself so it can release the decoder on unmount, which react would not undo.
function LogoVideo({src, ...props}) {
  const ref = useRef(null);

  useEffect(() => {
    const video = ref.current;
    video.src = src;
    return () => {
      video.pause();
      video.removeAttribute('src');
      video.load();
    };
  }, [src]);

  return <video ref={ref} muted loop playsInline preload="auto" {...props} />;
}

export function ProjectCard({modal, onClose, item}) {
  const animation = (enter, exit) => `animate__animated animate__${modal.isOpen ? enter : exit}`;
  const jingle = item?.jingle;
  const stopJingle = useRef(null);
  const logoVideo = SUPPORTS_ALPHA_WEBM
    ? (SMALL_SCREEN && item?.logoVideoMobile) || item?.logoVideo
    : undefined;
  const logoAnimation = animation('zoomIn', 'zoomOut');
  const logoClass = `project-img ${logoAnimation}`;

  const onLogoAnimationStart = (event) => {
    if (!modal.isOpen || event.animationName !== 'zoomIn') return;

    const logo = event.currentTarget;
    if (logo instanceof HTMLVideoElement) {
      logo.currentTime = 0;
      logo.play().catch(() => {});
    }
    if (jingle) {
      stopJingle.current?.();
      stopJingle.current = playJingle(jingle);
    }
  };

  useEffect(() => {
    if (!modal.isOpen || !jingle) return undefined;

    loadSound(jingle);
    return () => {
      stopJingle.current?.();
      stopJingle.current = null;
    };
  }, [modal.isOpen, jingle]);

  return (
    <Modal
      open={modal.isOpen}
      onClose={onClose}
      onExited={modal.onExited}
      className="project"
      label={item?.label}
      enter="fadeIn"
      exit="fadeOut"
    >
      {item && (
        <>
          {logoVideo ? (
            <LogoVideo
              className={logoClass}
              src={logoVideo}
              aria-label={item.label}
              onAnimationStart={onLogoAnimationStart}
            />
          ) : item.logo ? (
            <img
              className={logoClass}
              src={item.logo}
              alt={item.label}
              onAnimationStart={onLogoAnimationStart}
            />
          ) : (
            <h2 className={`project-title ${logoAnimation}`} onAnimationStart={onLogoAnimationStart}>
              {item.label}
            </h2>
          )}

          <div className="project-content">
            {item.desc && (
              <div className={`project-desc ${animation('zoomIn', 'zoomOut')}`}>
                <p className="tooltip-bubble project-text">{item.desc}</p>
                <span className="tooltip-line" aria-hidden="true" />
                <span className="tooltip-dot" aria-hidden="true" />
              </div>
            )}

            <div className={`project-controls ${animation('slideInUp', 'slideOutDown')}`}>
              <Button className="project-back" onClick={modal.hide} aria-label={t('menu.closeProject')}>
                <RoundIcon name="arrow_left" />
              </Button>
              {item.link && (
                <Button
                  href={item.link}
                  className="project-open"
                  sound="launch_app"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {t('menu.openProject')}
                </Button>
              )}
              {item.menu?.length ? (
                <ProjectMenu entries={item.menu} />
              ) : (
                <div className="button project-end project-end-empty" aria-hidden="true">
                  <RoundIcon name="arrow_left" />
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </Modal>
  );
}

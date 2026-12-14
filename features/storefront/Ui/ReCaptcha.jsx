import SharedReCaptcha from '@/components/shared-recaptcha';

const ReCaptcha = ({ sitekey, onCaptchaChange, ariaLabel, theme = 'light' }) => (
  <SharedReCaptcha
    sitekey={sitekey}
    onCaptchaChange={onCaptchaChange}
    ariaLabel={ariaLabel}
    theme={theme}
    tokenStorageKey="recaptchaToken"
    timeStorageKey="lastCaptchaTime"
  />
);

export default ReCaptcha;

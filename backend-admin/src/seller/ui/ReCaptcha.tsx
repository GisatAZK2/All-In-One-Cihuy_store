import SharedReCaptcha from '@/components/shared-recaptcha';

const ReCaptcha = ({ sitekey, onCaptchaChange, ariaLabel, theme = 'light' }: any) => (
  <SharedReCaptcha
    sitekey={sitekey}
    onCaptchaChange={onCaptchaChange}
    ariaLabel={ariaLabel}
    theme={theme}
    tokenStorageKey="captchaToken"
    timeStorageKey="captchaTimestamp"
  />
);

export default ReCaptcha;

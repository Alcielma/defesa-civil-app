import { ReactNode } from 'react';
import './OptionGroup.css';

export interface OptionGroupProps {
  label: string;
  children: ReactNode;
  helperText?: string;
  error?: string;
  required?: boolean;
  role?: 'group' | 'radiogroup';
}

const OptionGroup = ({
  label,
  children,
  helperText,
  error,
  required,
  role = 'group',
}: OptionGroupProps) => {
  return (
    <fieldset className="option-group">
      <legend className="option-group__label">
        {label}
        {required && (
          <span className="option-group__required" aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </legend>
      {helperText && !error && <p className="option-group__helper">{helperText}</p>}
      {error && <p className="option-group__error">{error}</p>}
      <div className="option-group__options" role={role}>
        {children}
      </div>
    </fieldset>
  );
};

export type CheckboxGroupProps = Omit<OptionGroupProps, 'role'>;
export type RadioGroupProps = Omit<OptionGroupProps, 'role'>;

export const CheckboxGroup = (props: CheckboxGroupProps) => (
  <OptionGroup {...props} role="group" />
);

export const RadioGroup = (props: RadioGroupProps) => (
  <OptionGroup {...props} role="radiogroup" />
);

export default OptionGroup;


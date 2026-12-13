import { useId } from 'react';
import * as SelectPrimitive from '@radix-ui/react-select';
import { Check, ChevronDown, ChevronUp } from 'lucide-react';
import './select.css';

type SelectOption<Value extends string> = {
  value: Value;
  label: string;
};

type SelectProps<Value extends string> = {
  label: string;
  value: Value;
  options: readonly SelectOption<Value>[];
  onChange: (value: Value) => void;
  disabled?: boolean;
};

// Radix reserves the empty string for the placeholder. Filters use it for "All".
const itemValue = (value: string) => `option:${value}`;

export function Select<Value extends string>({ label, value, options, onChange, disabled }: SelectProps<Value>) {
  const id = useId();
  const selected = options.find((option) => option.value === value);

  function changeSelection(value: string) {
    const option = options.find((option) => itemValue(option.value) === value);
    if (option) onChange(option.value);
  }

  return <div className="select-field">
    <label htmlFor={id} id={`${id}-label`}>{label}</label>
    <SelectPrimitive.Root value={selected ? itemValue(selected.value) : ''} onValueChange={changeSelection} disabled={disabled || options.length === 0}>
      <SelectPrimitive.Trigger type="button" id={id} aria-labelledby={`${id}-label`} className="select-trigger">
        <span className="select-value"><SelectPrimitive.Value placeholder="No options" /></span>
        <SelectPrimitive.Icon asChild><ChevronDown size={15} className="select-chevron" aria-hidden="true" /></SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content position="popper" align="start" sideOffset={5} collisionPadding={10} className="select-content" aria-labelledby={`${id}-label`}>
          <SelectPrimitive.ScrollUpButton className="select-scroll"><ChevronUp size={14} aria-hidden="true" /></SelectPrimitive.ScrollUpButton>
          <SelectPrimitive.Viewport className="select-viewport">
            {options.map((option) => <SelectPrimitive.Item value={itemValue(option.value)} key={option.value} className="select-option">
              <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
              <SelectPrimitive.ItemIndicator className="select-indicator"><Check size={15} aria-hidden="true" /></SelectPrimitive.ItemIndicator>
            </SelectPrimitive.Item>)}
          </SelectPrimitive.Viewport>
          <SelectPrimitive.ScrollDownButton className="select-scroll"><ChevronDown size={14} aria-hidden="true" /></SelectPrimitive.ScrollDownButton>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  </div>;
}

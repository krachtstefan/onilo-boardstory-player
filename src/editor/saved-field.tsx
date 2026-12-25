import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { useForm } from "@tanstack/react-form";
import { type ComponentProps, useEffect, useEffectEvent, useId, useRef } from "react";
import type { z } from "zod";
import { useSave } from "./use-save";

/**
 * A text field that checks and stores its text on Enter and when it loses the focus, never while
 * someone types. Invalid text stays with an error. After a failed write the stored text returns.
 */
export function SavedField<Value>({
  saved,
  schema,
  onSave,
  onSaved,
  errorClassName,
  "aria-describedby": description,
  ...input
}: Omit<ComponentProps<typeof Input>, "value" | "defaultValue" | "onChange" | "onBlur"> & {
  /** The stored value as text. */
  saved: string;
  /** Turns the text into a value or says what is wrong with it. */
  schema: z.ZodType<Value, string>;
  /** Resolves to false or undefined if there was nothing to change. */
  onSave: (value: Value) => PromiseLike<boolean | object | undefined>;
  /** Called once a new value is stored. */
  onSaved: (value: Value, rechecked: boolean) => void;
  errorClassName?: string;
}) {
  const errorId = useId();
  const formElement = useRef<HTMLFormElement>(null);
  const { problem, setProblem, save } = useSave();
  /** The text a pending or finished save is about. Anything else in the field is newer. */
  const settled = useRef(saved);

  const form = useForm({
    defaultValues: { text: saved },
    // Saving can take a while, and the next change must not have to wait for it.
    onSubmitMeta: { recheck: false },
    onSubmit: ({ value, meta }) => void store(value.text, meta.recheck),
  });

  // Moving a neighbor can make a rejected time fit. Leave the field alone while someone edits it.
  const previousSchema = useRef(schema);
  useEffect(() => {
    if (previousSchema.current === schema) return;
    previousSchema.current = schema;
    if (
      form.getFieldMeta("text")?.errors.length &&
      !formElement.current?.contains(document.activeElement)
    ) {
      void form.handleSubmit({ recheck: true });
    }
  }, [form, schema]);

  /** Shows the stored text, unless someone has typed on in the meantime. */
  function show(text: string) {
    if (form.state.values.text === settled.current) form.reset({ text });
    settled.current = text;
  }

  async function store(text: string, rechecked = false) {
    const { data } = schema.safeParse(text);
    if (data === undefined || text === settled.current) return;
    settled.current = text;
    if (await save(() => onSave(data))) onSaved(data, rechecked);
    else show(saved);
  }

  const showSaved = useEffectEvent(show);
  useEffect(() => showSaved(saved), [saved]);

  // The story can close under a field, for example when an upload finishes.
  const storeRest = useEffectEvent(() => void store(form.state.values.text));
  useEffect(() => () => storeRest(), []);

  return (
    <form
      ref={formElement}
      noValidate
      className="contents"
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.Field name="text" validators={{ onSubmit: schema }}>
        {(field) => {
          const [error] = field.state.meta.errors;
          return (
            <>
              <Input
                {...input}
                value={field.state.value}
                aria-invalid={error !== undefined}
                aria-describedby={description ? `${description} ${errorId}` : errorId}
                onChange={(event) => {
                  setProblem("");
                  field.handleChange(event.target.value);
                }}
                onBlur={() => void form.handleSubmit()}
              />
              <FieldError id={errorId} className={errorClassName}>
                {problem || error?.message}
              </FieldError>
            </>
          );
        }}
      </form.Field>
    </form>
  );
}

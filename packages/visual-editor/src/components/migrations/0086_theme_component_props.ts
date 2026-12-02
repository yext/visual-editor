import type { Migration, MigrationAction } from "../../utils/migrate.ts";

const headingRole = (level: number) =>
  level === 1 ? "headline" : level === 2 ? "section-title" : "card-title";

const bodyRole = (variant: unknown) => {
  switch (variant) {
    case "xs":
    case "sm":
      return "body-small";
    case "base":
      return "body";
    case "lg":
      return "body-large";
    default:
      return undefined;
  }
};

type HeadingStyles = {
  level?: number;
  typographyRole?: string;
};

const addHeadingRole = (styles: HeadingStyles) => ({
  ...styles,
  typographyRole: styles.typographyRole ?? headingRole(styles.level ?? 2),
});

const placeHeading = (
  slot: { type: string; props: { styles?: HeadingStyles } }[] | undefined,
  level: number,
  semanticLevelOverride?: "p"
) =>
  slot?.map((item) =>
    item.type === "HeadingTextSlot" || item.type === "HeadingText"
      ? {
          ...item,
          props: {
            ...item.props,
            styles: {
              ...addHeadingRole(item.props.styles ?? {}),
              level,
              semanticLevelOverride,
            },
          },
        }
      : item
  );

const migrateHeading: MigrationAction = {
  action: "updated",
  propTransformation: (props) =>
    props.styles ? { ...props, styles: addHeadingRole(props.styles) } : props,
};

const migrateHoursStatus: MigrationAction = {
  action: "updated",
  propTransformation: (props) => {
    const { bodyVariant, ...styles } = props.styles ?? {};
    const typographyRole = bodyRole(bodyVariant);
    return typographyRole
      ? {
          ...props,
          styles: {
            ...styles,
            typographyRole: styles.typographyRole ?? typographyRole,
          },
        }
      : props;
  },
};

const migratePhone: MigrationAction = {
  action: "updated",
  propTransformation: (props) => {
    const styles = props.styles;
    if (!styles || styles.backgroundColor !== undefined) {
      return props;
    }
    return {
      ...props,
      styles: {
        ...styles,
        // The old color controls both the phone link and the icon background.
        backgroundColor:
          styles.color?.selectedColor &&
          styles.color.selectedColor !== "default"
            ? styles.color
            : "muted",
      },
    };
  },
};

type LocatorCardProps = {
  primaryHeading?: { headingLevel?: number; typographyRole?: string };
  secondaryHeading?: { variant?: string; typographyRole?: string };
  tertiaryHeading?: { variant?: string; typographyRole?: string };
};

const migrateLocatorBodyHeading = (
  heading: LocatorCardProps["secondaryHeading"]
) => {
  if (!heading) {
    return heading;
  }
  const { variant, ...props } = heading;
  const typographyRole = bodyRole(variant);
  return typographyRole
    ? { ...props, typographyRole: props.typographyRole ?? typographyRole }
    : heading;
};

export const themeComponentProps: Migration = {
  Directory: {
    action: "updated",
    propTransformation: (props) => ({
      ...props,
      slots: {
        ...props.slots,
        TitleSlot: placeHeading(props.slots?.TitleSlot, 1),
        SiteNameSlot: placeHeading(props.slots?.SiteNameSlot, 2, "p"),
      },
    }),
  },
  DirectoryCard: {
    action: "updated",
    propTransformation: (props) => ({
      ...props,
      slots: {
        ...props.slots,
        HeadingSlot: placeHeading(props.slots?.HeadingSlot, 2),
      },
    }),
  },
  HeadingText: migrateHeading,
  HeadingTextSlot: migrateHeading,
  HoursStatus: migrateHoursStatus,
  HoursStatusSlot: migrateHoursStatus,
  Phone: migratePhone,
  PhoneSlot: migratePhone,
  Locator: {
    action: "updated",
    propTransformation: (props) => {
      if (!Array.isArray(props.resultCard)) {
        return props;
      }
      return {
        ...props,
        resultCard: props.resultCard.map(
          (card: { props?: LocatorCardProps }) => {
            if (!card?.props) {
              return card;
            }
            const { primaryHeading, secondaryHeading, tertiaryHeading } =
              card.props;
            return {
              ...card,
              props: {
                ...card.props,
                primaryHeading: primaryHeading && {
                  ...primaryHeading,
                  typographyRole:
                    primaryHeading.typographyRole ??
                    headingRole(primaryHeading.headingLevel ?? 3),
                  headingLevel: 2,
                },
                secondaryHeading: migrateLocatorBodyHeading(secondaryHeading),
                tertiaryHeading: migrateLocatorBodyHeading(tertiaryHeading),
              },
            };
          }
        ),
      };
    },
  },
};

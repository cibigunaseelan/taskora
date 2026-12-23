import { useContext, useMemo, useState, type ReactNode } from "react";
import { Animated, FlatList, type ListRenderItem, StyleSheet, Text, View } from "react-native";
import { CaretLeft } from "phosphor-react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ScreenChromeContext } from "@/components/workspace/screen-chrome";
import { useBottomInset } from "@/components/workspace/use-bottom-inset";
import { WorkspaceGroupedCell } from "@/components/workspace/workspace-list-row";
import { RiseIn } from "@/components/workspace/workspace-motion";
import { AnimatedPressable, usePressScale } from "@/components/workspace/workspace-press-scale";
import { useTheme } from "@/theme/theme-provider";
import { FONT_SCALE_CAP, typeStyle } from "@/theme/type-scale";
import { layout, spacing, theme } from "@/theme/native-theme";

// createAnimatedComponent drops the item type; the props are FlatList's own.
const AnimatedFlatList = Animated.createAnimatedComponent(FlatList) as unknown as typeof FlatList;

const BAR_HEIGHT = 48;
/** Scroll distance over which the large title hands over to the bar's small one. */
const COLLAPSE_START = 28;
const COLLAPSE_END = 56;

const usePalette = () => {
  const { isDark } = useTheme();
  return isDark ? theme.dark : theme.light;
};

const LargeTitle = ({ subtitle, title }: { readonly subtitle?: string | undefined; readonly title: string }) => {
  const palette = usePalette();
  return (
    <View style={styles.title}>
      <Text
        accessibilityRole="header"
        maxFontSizeMultiplier={FONT_SCALE_CAP}
        numberOfLines={3}
        style={[typeStyle("2xl", { weight: 700 }), { color: palette.text }]}
      >
        {title}
      </Text>
      {subtitle === undefined ? null : (
        <Text style={[typeStyle("sm"), { color: palette.text2 }]}>{subtitle}</Text>
      )}
    </View>
  );
};

const BackButton = ({ onBack }: { readonly onBack: () => void }) => {
  const palette = usePalette();
  const press = usePressScale();
  return (
    <AnimatedPressable
      accessibilityLabel="Back"
      accessibilityRole="button"
      onPress={onBack}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      style={[styles.back, press.pressStyle]}
    >
      <CaretLeft color={palette.accent} size={26} weight="bold" />
    </AnimatedPressable>
  );
};

/** The bar that fades in under the status bar as the large title scrolls away. */
const CollapsedBar = ({ scrollY, title }: { readonly scrollY: Animated.Value; readonly title: string | undefined }) => {
  const palette = usePalette();
  const { onBack } = useContext(ScreenChromeContext);
  const shown = useMemo(
    () =>
      scrollY.interpolate({
        extrapolate: "clamp",
        inputRange: [COLLAPSE_START, COLLAPSE_END],
        outputRange: [0, 1],
      }),
    [scrollY],
  );
  const lift = useMemo(() => shown.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }), [shown]);

  return (
    <View pointerEvents="box-none" style={styles.topBar}>
      <Animated.View
        // The large title is the screen's header; this one only repeats it.
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          styles.barFill,
          { backgroundColor: palette.bg, borderBottomColor: palette.border, opacity: shown },
        ]}
      >
        <Animated.Text
          maxFontSizeMultiplier={1.3}
          numberOfLines={1}
          style={[
            typeStyle("md", { weight: 600 }),
            styles.barTitle,
            { color: palette.text, transform: [{ translateY: lift }] },
          ]}
        >
          {title}
        </Animated.Text>
      </Animated.View>
      {onBack === undefined ? null : <BackButton onBack={onBack} />}
    </View>
  );
};

/** The scroll wiring and paddings both page frames share. */
const useScreenFrame = () => {
  const { bottomBar, onBack } = useContext(ScreenChromeContext);
  const bottomInset = useBottomInset();
  const [scrollY] = useState(() => new Animated.Value(0));
  const onScroll = useMemo(
    () => Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true }),
    [scrollY],
  );
  const padding = {
    paddingBottom: spacing.s8 + bottomInset + bottomBar,
    paddingTop: onBack === undefined ? spacing.s4 : BAR_HEIGHT,
  };
  return { onScroll, padding, scrollY };
};

export interface WorkspaceScreenProps {
  readonly children: ReactNode;
  readonly subtitle?: string;
  readonly title?: string;
  readonly toolbar?: ReactNode;
}

/** The page frame: a large title that collapses into the top bar over a padded, scrolling column. */
export const WorkspaceScreen = ({ children, subtitle, title, toolbar }: WorkspaceScreenProps) => {
  const palette = usePalette();
  const { onScroll, padding, scrollY } = useScreenFrame();

  return (
    <SafeAreaView edges={["top"]} style={[styles.host, { backgroundColor: palette.bg }]}>
      <View style={styles.host}>
        <Animated.ScrollView
          automaticallyAdjustKeyboardInsets
          contentContainerStyle={[styles.content, padding]}
          keyboardShouldPersistTaps="handled"
          onScroll={onScroll}
          scrollEventThrottle={16}
          style={styles.host}
        >
          {title === undefined ? null : <LargeTitle subtitle={subtitle} title={title} />}
          {toolbar}
          {children}
        </Animated.ScrollView>
        <CollapsedBar scrollY={scrollY} title={title} />
      </View>
    </SafeAreaView>
  );
};

export interface WorkspaceListScreenProps<T> {
  readonly data: readonly T[];
  /** Shown instead of rows when `data` is empty: loading bones, an error or an empty state. */
  readonly empty?: ReactNode;
  /** Re-renders rows whose inputs live outside `data` and `renderItem`. */
  readonly extraData?: unknown;
  /** Rendered after the last row (a load-more spinner, a count). */
  readonly footer?: ReactNode;
  /** Extras under the title and toolbar that scroll with the list (filters, a search box). */
  readonly header?: ReactNode;
  readonly keyExtractor: (item: T) => string;
  /** A new value makes the rows arrive again, for example when the filter changes. */
  readonly motionKey?: string;
  readonly onEndReached?: () => void;
  readonly onEndReachedThreshold?: number;
  readonly onRefresh?: () => void;
  readonly refreshing?: boolean;
  readonly renderItem: ListRenderItem<T>;
  readonly subtitle?: string;
  readonly title?: string;
  readonly toolbar?: ReactNode;
}

/**
 * The virtualized page frame: the same collapsing title as WorkspaceScreen,
 * with the rows windowed by a FlatList. Consecutive rows are drawn as one
 * inset group, so `renderItem` returns a bare row, not its own card. Pass a
 * memoized row component and stable callbacks.
 */
export const WorkspaceListScreen = <T,>({
  data,
  empty,
  extraData,
  footer,
  header,
  keyExtractor,
  motionKey = "",
  onEndReached,
  onEndReachedThreshold,
  onRefresh,
  refreshing,
  renderItem,
  subtitle,
  title,
  toolbar,
}: WorkspaceListScreenProps<T>) => {
  const palette = usePalette();
  const { onScroll, padding, scrollY } = useScreenFrame();
  const lastIndex = data.length - 1;

  const renderCell = useMemo<ListRenderItem<T>>(
    () =>
      function GroupedItem(info) {
        return (
          <RiseIn index={info.index} key={motionKey}>
            <WorkspaceGroupedCell first={info.index === 0} last={info.index === lastIndex}>
              {renderItem(info)}
            </WorkspaceGroupedCell>
          </RiseIn>
        );
      },
    [lastIndex, motionKey, renderItem],
  );

  const listHeader = (
    <View style={styles.listHeader}>
      {title === undefined ? null : <LargeTitle subtitle={subtitle} title={title} />}
      {toolbar}
      {header}
    </View>
  );

  return (
    <SafeAreaView edges={["top"]} style={[styles.host, { backgroundColor: palette.bg }]}>
      <View style={styles.host}>
        <AnimatedFlatList
          automaticallyAdjustKeyboardInsets
          contentContainerStyle={[styles.listContent, padding]}
          data={data}
          extraData={extraData}
          keyboardShouldPersistTaps="handled"
          keyExtractor={keyExtractor}
          ListEmptyComponent={empty === undefined ? undefined : <>{empty}</>}
          ListFooterComponent={footer === undefined ? undefined : <View style={styles.listFooter}>{footer}</View>}
          ListHeaderComponent={listHeader}
          onEndReached={onEndReached}
          onEndReachedThreshold={onEndReachedThreshold}
          onRefresh={onRefresh}
          onScroll={onScroll}
          refreshing={refreshing}
          renderItem={renderCell}
          scrollEventThrottle={16}
          style={styles.host}
        />
        <CollapsedBar scrollY={scrollY} title={title} />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  back: {
    alignItems: "center",
    height: BAR_HEIGHT,
    justifyContent: "center",
    marginLeft: spacing.s1,
    width: BAR_HEIGHT,
  },
  topBar: {
    height: BAR_HEIGHT,
    justifyContent: "center",
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
  },
  barFill: {
    alignItems: "center",
    borderBottomWidth: 0.5,
    justifyContent: "center",
    paddingHorizontal: BAR_HEIGHT + spacing.s2,
  },
  barTitle: {
    textAlign: "center",
  },
  content: {
    gap: spacing.s5,
    paddingHorizontal: layout.gutter,
  },
  host: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: layout.gutter,
  },
  listFooter: {
    paddingTop: spacing.s4,
  },
  listHeader: {
    gap: spacing.s4,
    paddingBottom: spacing.s4,
  },
  title: {
    gap: 2,
  },
});

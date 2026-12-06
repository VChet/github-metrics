import { computed, shallowRef } from "vue";
import { useParentElement, useSwipe, type UseSwipeDirection, type UseSwipeOptions } from "@vueuse/core";
import { useRouter } from "vue-router";
import type { Tab } from "@/types/tab";

function getHorizontalScrollEdges(target: EventTarget | null): { left: boolean, right: boolean } | null {
  if (!(target instanceof Element)) return null;

  let element: Element | null = target;
  while (element) {
    const { overflowX } = getComputedStyle(element);
    if (element.scrollWidth > element.clientWidth && ["auto", "scroll"].includes(overflowX)) {
      return {
        left: element.scrollLeft <= 0,
        right: element.scrollLeft + element.clientWidth >= element.scrollWidth - 1
      };
    }

    element = element.parentElement;
  }

  return null;
}

export function useTabSwipe(tabs: readonly Tab[], options?: UseSwipeOptions) {
  const router = useRouter();
  const scrollEdges = shallowRef<{ left: boolean, right: boolean } | null>(null);

  const currentTabIndex = computed<number>(() => {
    return tabs.findIndex(({ value }) => value === router.currentRoute.value.name);
  });

  function navigate(index: number): void {
    router.replace({ name: tabs[index].value });
  }

  const { isSwiping, direction } = useSwipe(useParentElement(), {
    onSwipeStart(event) { scrollEdges.value = getHorizontalScrollEdges(event.target); },
    onSwipeEnd(_event, swipeDirection) {
      const target = getNavigationTarget(swipeDirection);
      scrollEdges.value = null;
      if (target) navigate(target);
    },
    ...options
  });

  function canNavigateInDirection(swipeDirection: UseSwipeDirection): boolean {
    if (!scrollEdges.value) return true;
    if (swipeDirection === "right") return scrollEdges.value.left;
    if (swipeDirection === "left") return scrollEdges.value.right;
    return false;
  }

  function getNavigationTarget(swipeDirection: UseSwipeDirection): number | null {
    if (!canNavigateInDirection(swipeDirection)) return null;

    const offset = swipeDirection === "right" ? -1 : swipeDirection === "left" ? 1 : 0;
    const index = currentTabIndex.value + offset;
    return offset && index >= 0 && index < tabs.length ? index : null;
  }

  const navigationTarget = computed<number | null>(() => getNavigationTarget(direction.value));
  const isLeftChevron = computed<boolean>(() => navigationTarget.value !== null && direction.value === "right");
  const isRightChevron = computed<boolean>(() => navigationTarget.value !== null && direction.value === "left");

  return {
    isSwiping,
    direction,
    isLeftChevron,
    isRightChevron
  };
}

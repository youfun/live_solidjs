// polyfill recommended by Vite https://vitejs.dev/config/build-options#build-modulepreload
import "vite/modulepreload-polyfill";

import { Context } from "./context";
import { Counter } from "./counter";
import { DelaySlider } from "./delay-slider";
import { FlashSonner } from "./flash-sonner";
import { FormExample } from "./form-example";
import { GithubCode } from "./github-code";
import { Lazy } from "./lazy";
import { Link } from "./link";
import { LinkExample } from "./link-example";
import { LogList } from "./log-list";
import { SSR } from "./ssr";
import { Simple } from "./simple";
import { SimpleProps } from "./simple-props";
import { Slot } from "./slot";
import { Typescript } from "./typescript";
import AdvancedChat from "./AdvancedChat";
import { SwitchLanguage } from "./switch-language";
import Upload from "./file-upload";
import NewFeaturesDemo from "./NewFeaturesDemo";
import EventHandlerDemo from "./EventHandlerDemo";

export default {
  Context,
  Counter,
  DelaySlider,
  FlashSonner,
  FormExample,
  GithubCode,
  Lazy,
  Link,
  LinkExample,
  LogList,
  SSR,
  Simple,
  SimpleProps,
  Slot,
  AdvancedChat,
  Typescript,
  SwitchLanguage,
  Upload,
  NewFeaturesDemo,
  EventHandlerDemo,
};

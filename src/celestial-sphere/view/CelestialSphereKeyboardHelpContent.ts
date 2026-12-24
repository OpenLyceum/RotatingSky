/**
 * CelestialSphereKeyboardHelpContent.ts
 *
 * Keyboard Shortcuts dialog for the Celestial Sphere screen. Guide-star and sky-
 * camera rows come from RotatingSkyHotkeyData so icons stay in sync
 * with the listeners.
 */

import {
  BasicActionsKeyboardHelpSection,
  KeyboardHelpSection,
  KeyboardHelpSectionRow,
  SliderControlsKeyboardHelpSection,
  TimeControlsKeyboardHelpSection,
  TwoColumnKeyboardHelpContent,
} from "scenerystack/scenery-phet";
import RotatingSkyHotkeyData from "../../common/RotatingSkyHotkeyData.js";
import { advanceSiderealTimeHelpRow } from "../../common/view/advanceSiderealTimeHelpRow.js";
import { StringManager } from "../../i18n/StringManager.js";

export class CelestialSphereKeyboardHelpContent extends TwoColumnKeyboardHelpContent {
  public constructor() {
    const kb = StringManager.getInstance().getKeyboardHelpStrings();

    const skySection = new KeyboardHelpSection(kb.skyStringProperty, [
      KeyboardHelpSectionRow.fromHotkeyData(RotatingSkyHotkeyData.ROTATE_SKY, {
        labelStringProperty: kb.rotateSkyStringProperty,
        pdomLabelStringProperty: kb.rotateSkyDescriptionStringProperty,
      }),
      KeyboardHelpSectionRow.fromHotkeyData(RotatingSkyHotkeyData.ROTATE_ABOUT_ZENITH, {
        labelStringProperty: kb.rotateAboutZenithStringProperty,
        pdomLabelStringProperty: kb.rotateAboutZenithDescriptionStringProperty,
      }),
      advanceSiderealTimeHelpRow(kb.advanceSiderealTimeStringProperty, kb.advanceSiderealTimeDescriptionStringProperty),
      KeyboardHelpSectionRow.fromHotkeyData(RotatingSkyHotkeyData.MOVE_GUIDE_STAR, {
        labelStringProperty: kb.moveGuideStarStringProperty,
        pdomLabelStringProperty: kb.moveGuideStarDescriptionStringProperty,
      }),
    ]);

    super(
      [skySection, new SliderControlsKeyboardHelpSection(), new TimeControlsKeyboardHelpSection()],
      [new BasicActionsKeyboardHelpSection()],
    );
  }
}

package com.quranapp.tajweed

import com.facebook.react.bridge.ReadableArray
import com.facebook.react.uimanager.SimpleViewManager
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.annotations.ReactProp

class TajweedTextViewManager : SimpleViewManager<TajweedTextView>() {
  override fun getName() = "TajweedText"

  override fun createViewInstance(context: ThemedReactContext) = TajweedTextView(context)

  @ReactProp(name = "text")
  fun setText(view: TajweedTextView, value: String?) = view.setText(value)

  /** flat list: start, end, color, start, end, color, ... (UTF-16 indices) */
  @ReactProp(name = "spans")
  fun setSpans(view: TajweedTextView, value: ReadableArray?) {
    val out = ArrayList<IntArray>()
    if (value != null) {
      var i = 0
      while (i + 2 < value.size()) {
        out.add(intArrayOf(value.getInt(i), value.getInt(i + 1), value.getDouble(i + 2).toLong().toInt()))
        i += 3
      }
    }
    view.setSpans(out)
  }

  @ReactProp(name = "fontSize", defaultFloat = 16f)
  fun setFontSize(view: TajweedTextView, value: Float) = view.setFontSize(value)

  @ReactProp(name = "lineHeight", defaultFloat = 0f)
  fun setLineHeight(view: TajweedTextView, value: Float) = view.setLineHeight(value)

  @ReactProp(name = "overhang", defaultFloat = 0f)
  fun setOverhang(view: TajweedTextView, value: Float) = view.setOverhang(value)

  @ReactProp(name = "baseColor", customType = "Color")
  fun setBaseColor(view: TajweedTextView, value: Int?) = view.setBaseColor(value ?: 0xFF111111.toInt())

  @ReactProp(name = "fontFamily")
  fun setFontFamily(view: TajweedTextView, value: String?) = view.setFontFamily(value)
}

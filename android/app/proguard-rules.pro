# kotlinx.serialization keeps its generated serializers
-keepattributes *Annotation*, InnerClasses
-dontnote kotlinx.serialization.**
-keepclassmembers class io.github.sandeep12a7.feedfree.core.** {
    *** Companion;
}
-keepclasseswithmembers class io.github.sandeep12a7.feedfree.core.** {
    kotlinx.serialization.KSerializer serializer(...);
}
-keep,includedescriptorclasses class io.github.sandeep12a7.feedfree.core.**$$serializer { *; }

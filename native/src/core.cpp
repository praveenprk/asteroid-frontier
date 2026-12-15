#include "frontier/core.hpp"
#include <algorithm>
std::int32_t frontier_abi_version() noexcept { return 1; }
std::int32_t frontier_extract(std::int32_t requested, std::int32_t available, std::int32_t free_capacity) noexcept {
  return std::max<std::int32_t>(0, std::min({requested, available, free_capacity}));
}

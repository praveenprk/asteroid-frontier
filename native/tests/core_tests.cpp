#include "frontier/core.hpp"
#include <cstdlib>
int main() {
  if(frontier_abi_version()!=1) return EXIT_FAILURE;
  if(frontier_extract(100, 25, 80)!=25) return EXIT_FAILURE;
  if(frontier_extract(100, 80, 10)!=10) return EXIT_FAILURE;
  if(frontier_extract(2, 80, 10)!=2) return EXIT_FAILURE;
  if(frontier_extract(-1, 80, 10)!=0) return EXIT_FAILURE;
  if(frontier_extract(100, 0, 10)!=0) return EXIT_FAILURE;
  return EXIT_SUCCESS;
}
